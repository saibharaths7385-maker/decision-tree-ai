from repository import git


def fixture(root, guided=False):
    git(root, "init", "-b", "main", "--template=")

    def commit(msg):
        git(root, "add", "--", ".")
        git(
            root,
            "-c",
            "user.name=Demo",
            "-c",
            "user.email=demo@example.invalid",
            "commit",
            "-m",
            msg,
        )

    def write(name, data):
        (root / name).write_bytes(data.encode())

    write("settings.json", '{"theme":"light","login":true,"debug":false,"timeout":30}')
    write("health.json", '{"ready":true}')
    write("welcome.txt", "Welcome")
    write("legacy.txt", "obsolete")
    commit("Synthetic baseline")
    write("settings.json", '{"theme":"dark","login":false,"debug":true}')
    write("health.json", "{")
    write("welcome.txt", "Welcome to Orbit")
    (root / "legacy.txt").unlink()
    write("release.md", "Deployment guide")
    (root / ".github/workflows").mkdir(parents=True)
    write(".github/workflows/release.yml", "# demo change")
    commit("Synthetic candidate")
    if guided:
        write(
            "settings.json", '{"theme":"dark","login":true,"debug":false,"timeout":30}'
        )
        write("health.json", '{"ready":true}')
        (root / ".github/workflows/release.yml").unlink()
        commit("Synthetic correction")


def guided_contract():
    c = contract()
    c["requirements"][-1].update(title="Require a healthy release", checkIds=["C9"])
    c["checks"].append(
        dict(
            id="C9", type="jsonEquals", path="health.json", pointer="/ready", value=True
        )
    )
    return c


def contract():
    c = dict(
        schema=1,
        id="Orbit",
        revision=1,
        allow=[
            "settings.json",
            "welcome.txt",
            "legacy.txt",
            "health.json",
            "release.md",
        ],
        deny=[".github/"],
        requirements=[],
        checks=[],
    )
    for i, (title, t, p, args) in enumerate(
        [
            (
                "Enable dark theme",
                "jsonEquals",
                "settings.json",
                dict(pointer="/theme", value="dark"),
            ),
            (
                "Preserve login access",
                "jsonEquals",
                "settings.json",
                dict(pointer="/login", value=True),
            ),
            ("Publish release guide", "fileExists", "release.md", {}),
            (
                "Keep debug disabled",
                "jsonEquals",
                "settings.json",
                dict(pointer="/debug", value=False),
            ),
            (
                "Verify health signal",
                "jsonExists",
                "health.json",
                dict(pointer="/ready"),
            ),
            ("Retire legacy file", "fileAbsent", "legacy.txt", {}),
            (
                "Set request timeout",
                "jsonExists",
                "settings.json",
                dict(pointer="/timeout"),
            ),
            (
                "Update welcome message",
                "textContains",
                "welcome.txt",
                dict(literal="Orbit"),
            ),
            ("Confirm owner review", None, None, {}),
        ],
        1,
    ):
        k = f"C{i}"
        c["requirements"].append(
            dict(
                id=f"REQ-{i:02}",
                title=title,
                priority="High" if i in (2, 4) else "Normal",
                checkIds=[k] if t else [],
            )
        )
        if t:
            c["checks"].append(dict(id=k, type=t, path=p, **args))
    return c
