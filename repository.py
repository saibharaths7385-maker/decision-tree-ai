import tempfile, io
import os, shutil, re, subprocess, threading, time
from pathlib import Path
from contract import require, Invalid, path

GIT = shutil.which("git")
MB = 1024**2
ENV = {
    k: os.environ[k] for k in ("PATH", "SYSTEMROOT", "TEMP", "TMP") if k in os.environ
}
ENV.update(
    GIT_CONFIG_NOSYSTEM="1",
    GIT_CONFIG_GLOBAL=os.devnull,
    GIT_TERMINAL_PROMPT="0",
    GIT_NO_LAZY_FETCH="1",
    GIT_ALLOW_PROTOCOL="",
    GIT_OPTIONAL_LOCKS="0",
    GIT_NO_REPLACE_OBJECTS="1",
)


def git(root, *args, limit=8 * MB, timeout=5, input_file=None):
    require(GIT, "Install Git first")
    cmd = [
        GIT,
        "--no-pager",
        "-c",
        "core.hooksPath=" + os.devnull,
        "-c",
        "core.fsmonitor=false",
        "-c",
        "core.untrackedCache=false",
        *([] if args[0] == "init" else ["--git-dir=.git", "--work-tree=."]),
        *args,
    ]
    with subprocess.Popen(
        cmd,
        cwd=root,
        env=ENV,
        shell=False,
        stdin=input_file if input_file is not None else subprocess.DEVNULL,
        stdout=subprocess.PIPE,
        stderr=subprocess.DEVNULL,
    ) as p:
        expired = threading.Event()

        def stop():
            expired.set()
            p.kill()

        timer = threading.Timer(timeout, stop)
        timer.start()
        try:
            data = p.stdout.read(limit + 1)
            if len(data) > limit:
                p.kill()
                raise Invalid("Git output limit exceeded")
            require(
                p.wait() == 0 and not expired.is_set(),
                "Git read failed. Check repository, revision and timeout",
            )
            return data
        finally:
            timer.cancel()


def check_names(tree):
    # Check every component, including directory aliases and file/folder conflicts.
    seen = {}
    for name in tree:
        prefix = ""
        for part in name.split("/"):
            prefix = prefix + "/" + part if prefix else part
            key = prefix.casefold()
            entry = (prefix, prefix == name)
            require(
                seen.setdefault(key, entry) == entry, "Ambiguous Windows tree paths"
            )


def reconcile(trees, changes):
    before, after = trees
    expected = {
        p for p in before.keys() | after.keys() if before.get(p) != after.get(p)
    }
    reported = set()
    for change in changes:
        for p in change["paths"]:
            require(p not in reported, "Duplicate change entry")
            reported.add(p)
    require(reported == expected, "Incomplete Git change list. Review blocked.")


def local_path(folder):
    """Expand Windows short names only after rejecting linked path components."""
    raw = Path(folder).absolute()
    require(not str(raw).startswith(("//", "\\\\")), "Use a local path")
    require(".." not in raw.parts, "Use a normalized local path")
    if os.name == "nt":
        import stat
        for component in (raw, *raw.parents):
            try:
                attrs = component.lstat().st_file_attributes
            except FileNotFoundError:
                continue
            require(not attrs & stat.FILE_ATTRIBUTE_REPARSE_POINT,
                    "Use a local directory without links or junctions")
        resolved = raw.resolve()
        require(not str(resolved).startswith("\\\\"), "Use a local path")
        return resolved
    return raw


class Repository:
    def __init__(self, root):
        self.root = local_path(root)
        g = self.root / ".git"
        require(
            not str(self.root).startswith(("//", "\\\\"))
            and g.is_dir()
            and (g / "HEAD").is_file()
            and (g / "objects").is_dir()
            and (g / "refs").is_dir()
            and not any(
                part.is_symlink() or part.is_junction()
                for part in (
                    self.root,
                    g,
                    g / "HEAD",
                    g / "refs",
                    g / "objects",
                    g / "objects/info",
                    g / "objects/pack",
                )
            )
            and not (g / "objects/info/alternates").is_symlink()
            and g.resolve() == g
            and (g / "objects").resolve() == g / "objects"
            and not (g / "objects/info/alternates").exists()
            and not (g / "commondir").exists()
            and not (g / "config").is_symlink()
            and not any((g / "objects/pack").glob("*.promisor")),
            "Select a regular local Git root",
        )
        require(
            b"extensions.partialclone"
            not in git(
                self.root, "config", "--local", "--no-includes", "--name-only", "--list"
            )
            .lower()
            .splitlines(),
            "Use a complete clone",
        )
        self.commits = (
            git(self.root, "rev-list", "--max-count=50", "HEAD").decode().splitlines()
        )
        require(self.commits, "Commit a revision first")
        self.cache = {}
        self.remaining = 16 * MB
        self.deadline = time.monotonic() + 30

    def tree(self, rev):
        require(
            re.fullmatch("[0-9a-f]{%d}" % len(self.commits[0]), rev)
            and git(self.root, "cat-file", "-t", rev) == b"commit\n",
            "Use a full commit hash",
        )
        tree = {}
        seen = set()
        for line in git(self.root, "ls-tree", "-rz", rev).split(b"\0")[:-1]:
            meta, name = line.split(b"\t", 1)
            mode, kind, oid = meta.decode().split()
            name = path(name.decode())
            require(
                name.casefold() not in seen and len(tree) < 10000,
                "Ambiguous or oversized tree",
            )
            seen.add(name.casefold())
            tree[name] = (mode, oid)
        check_names(tree)
        return tree

    def snapshot(self, base, candidate):
        self.trees = [self.tree(x) for x in [base, candidate]]
        parts = iter(
            git(
                self.root,
                "diff-tree",
                "--no-commit-id",
                "-r",
                "-z",
                "--name-status",
                "--no-ext-diff",
                "--no-textconv",
                "-M",
                "-l200",
                base,
                candidate,
                "--",
            )
            .decode()
            .split("\0")[:-1]
        )
        changes = []
        for code in parts:
            require(re.fullmatch(r"[AMDT]|R[0-9]{1,3}", code), "Unsupported Git change")
            names = [path(next(parts, ""))]
            if code.startswith("R"):
                names.append(path(next(parts, "")))
            changes.append(dict(kind=code[0], paths=names))
        reconcile(self.trees, changes)
        return changes

    def prefetch(self, checks):
        """Use exact IDs from committed trees. Keep individual reads as fallback."""
        oids = {}
        for a in checks:
            if a["type"] not in (
                "textContains",
                "textAbsent",
                "jsonExists",
                "jsonEquals",
            ):
                continue
            for tree in self.trees:
                entry = tree.get(a["path"])
                if (
                    entry
                    and entry[0] in ("100644", "100755")
                    and entry[1] not in self.cache
                ):
                    oids[entry[1]] = None
        if len(oids) < 3:
            return
        require(
            all(re.fullmatch("[a-f0-9]{40}(?:[a-f0-9]{24})?", x) for x in oids),
            "Invalid object ID",
        )

        def batch(option, limit):
            remaining = self.deadline - time.monotonic()
            require(remaining > 0, "Review timed out")
            with tempfile.TemporaryFile() as stream:
                stream.write(("\n".join(oids) + "\n").encode("ascii"))
                stream.seek(0)
                return git(
                    self.root,
                    "cat-file",
                    option,
                    input_file=stream,
                    limit=limit,
                    timeout=min(5, remaining),
                )

        try:
            headers = batch("--batch-check", 100 * len(oids)).splitlines()
            if len(headers) != len(oids):
                return
            sizes = []
            for oid, header in zip(oids, headers):
                if not header.startswith(oid.encode() + b" blob "):
                    return
                size = int(header.split()[-1])
                if not 0 <= size <= MB:
                    return
                sizes.append(size)
            if sum(sizes) > self.remaining:
                return
            data = io.BytesIO(batch("--batch", sum(sizes) + 100 * len(oids)))
            staged = {}
            for oid, header, size in zip(oids, headers, sizes):
                if data.readline() != header + b"\n":
                    return
                body = data.read(size)
                if len(body) != size or data.read(1) != b"\n" or b"\0" in body:
                    return
                staged[oid] = body.decode()
            if data.read(1):
                return
        except (ValueError, OSError):
            return
        self.cache.update(staged)
        self.remaining -= sum(sizes)

    def read(self, entry):
        mode, oid = entry
        require(mode in ("100644", "100755"), "Unsupported file type")
        if oid not in self.cache:
            require(time.monotonic() < self.deadline, "Review timed out")
            size = int(git(self.root, "cat-file", "-s", oid))
            require(size <= min(MB, self.remaining), "File exceeds evidence budget")
            self.remaining -= size
            data = git(self.root, "cat-file", "blob", oid, limit=size)
            require(
                len(data) == size and b"\0" not in data, "Binary or incomplete file"
            )
            self.cache[oid] = data.decode()
        return self.cache[oid]


def import_links(repo, checks, changes):
    """Heuristic direct imports in already cached, approved source blobs only."""
    import posixpath
    changed = {p:i for i,m in enumerate(changes) for p in m["paths"]}
    edges = []
    budget = 262144
    for i, check in enumerate(checks):
        name = check.get("path","")
        entry = repo.trees[1].get(name)
        if not entry or not name.endswith((".py",".js",".mjs")):
            continue
        body = repo.cache.get(entry[1])
        if not body or len(body)>min(budget,65536):
            continue
        budget -= len(body)
        targets = set()
        for line in body.splitlines()[:600]:
            if len(line)>512:
                continue
            if name.endswith(".py"):
                match = re.match(r"^\s*(?:import|from)\s+([A-Za-z_]\w*(?:\.\w+)*)\b",line)
                if match:
                    targets.add(match[1].replace(".","/")+".py")
            else:
                match = re.match(r"""^\s*import\s+(?:[^'"]+\s+from\s+)?['"](\.{1,2}/[^'"]+)['"]""",line)
                if match:
                    target = posixpath.normpath(posixpath.join(posixpath.dirname(name),match[1]))
                    targets.update([target,target+".js",target+"/index.js"])
        for target in sorted(targets.intersection(changed)):
            edges.append(dict(check=f"C{i+1}",file=f"F{changed[target]+1}"))
            if len(edges)>=128:
                return edges
    return edges
