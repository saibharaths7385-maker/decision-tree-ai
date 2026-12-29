"""DecisionTrace local Git bridge. Only open trusted developer-owned clones."""
import hashlib, json, os, re, secrets, sqlite3, subprocess, sys, tempfile, time
from pathlib import Path
from threading import Lock, Thread
from flask import Flask, request, jsonify, send_from_directory
from waitress import serve

app = Flask(__name__, static_folder=None)
app.config["MAX_CONTENT_LENGTH"] = 300000
HOST = "127.0.0.1:8765"
TOKEN = secrets.token_hex(32)
DB = Path.home() / ".decisiontrace-v1.sqlite3"
DEMO = tempfile.TemporaryDirectory()
roots = {"Demo": Path(DEMO.name)}
tickets = {}
lock = Lock()
cases = {}
env = {k:v for k,v in os.environ.items() if not k.upper().startswith("GIT_")}
env.update(GIT_CONFIG_NOSYSTEM="1", GIT_CONFIG_GLOBAL=os.devnull,
           GIT_TERMINAL_PROMPT="0", GIT_NO_LAZY_FETCH="1", GIT_NO_REPLACE_OBJECTS="1",
           GIT_AUTHOR_NAME="Demo", GIT_COMMITTER_NAME="Demo",
           GIT_AUTHOR_EMAIL="demo@example.invalid", GIT_COMMITTER_EMAIL="demo@example.invalid",
           GIT_AUTHOR_DATE="2025-01-01T12:00:00Z", GIT_COMMITTER_DATE="2025-01-01T12:00:00Z")

def git(root, *args, limit=1000000):
    cmd = ["git","-c","core.hooksPath="+os.devnull,"-c","core.fsmonitor=false",*args]
    with subprocess.Popen(cmd, cwd=root, shell=False, env=env, stdin=subprocess.DEVNULL,
                          stdout=subprocess.PIPE, stderr=subprocess.DEVNULL) as proc:
        buf = []
        def read():
            buf.append(proc.stdout.read(limit+1))
        worker = Thread(target=read, daemon=True)
        worker.start()
        worker.join(4)
        if worker.is_alive() or not buf or len(buf[0])>limit:
            proc.kill()
            raise ValueError("Git limit")
        try:
            if proc.wait(timeout=2):
                raise ValueError("Git failed")
        except subprocess.TimeoutExpired:
            proc.kill()
            raise
        return buf[0]

def demo():
    root = roots["Demo"]
    git(root,"init","-q")
    flow = root/".github/workflows/check.yml"
    flow.parent.mkdir(parents=True)
    good = '{"theme":"dark","login":true,"debug":false}'
    data = {"Baseline":good.replace("dark","light"),"Corrected":good,
            "Reordered":'{"debug":false,"login":true,"theme":"dark"}',
            "Wrong":good.replace("dark","blue"),"Login":good.replace("true","false"),
            "Debug":good.replace("false","true"),"Workflow":good,
            "Missing":'{"theme":"dark","debug":false}',"Malformed":"{",
            "Unsafe":'{"theme":"dark","login":false}'}
    for label, content in data.items():
        (root/"settings.json").write_text(content,encoding="utf8")
        (root/"health.json").write_text("{" if label=="Unsafe" else '{"ok":true}',encoding="utf8")
        flow.write_text("# edited" if label in ("Workflow","Unsafe") else "# protected",encoding="utf8")
        git(root,"add","--all")
        git(root,"commit","--allow-empty","-qm",label)
        cases[label] = git(root,"rev-parse","HEAD").decode().strip()

def revisions(root):
    return git(root,"rev-list","--max-count=100","HEAD").decode().splitlines()

def unique_fields(entries):
    obj = dict(entries)
    if len(obj) != len(entries):
        raise ValueError("Duplicate keys")
    return obj

def tree(root, rev, paths):
    result = {}
    total = 0
    for entry in git(root,"ls-tree","-rlz",rev).split(b"\0"):
        if not entry:
            continue
        header, name = entry.split(b"\t",1)
        mode, kind, oid, size = header.decode().split()
        p = name.decode()
        if len(result)>=5000 or len(p)>400 or "\\" in p or any(x in ("",".","..") for x in p.split("/")):
            raise ValueError()
        if any(ord(ch)<32 for ch in p):
            raise ValueError()
        if mode not in ("100644","100755"):
            raise ValueError()
        item = result[p] = {"oid":mode+":"+oid}
        if p in paths and int(size)<=65536 and not re.search(r"(^|/)\.env|secret|credential|\.pem$|\.key$|id_rsa",p,re.I):
            total += int(size)
            if total>500000:
                raise ValueError()
            raw = git(root,"cat-file","blob",oid,limit=65536)
            if b"\0" not in raw:
                try:
                    text = raw.decode()
                    if not re.search(r"(?i)(password|passwd|api[_-]?key|token|authorization|secret|-----BEGIN |gh[pousr]_|AKIA[A-Z0-9]{16})",text):
                        item["text"] = text
                except UnicodeError:
                    pass
    return result

@app.before_request
def guard():
    if request.host!=HOST or (request.headers.get("Sec-Fetch-Site") not in (None,"none","same-origin")):
        return "Local access only",403
    if request.method=="POST" and (request.headers.get("Origin")!="http://"+HOST or
            request.headers.get("X-Session")!=TOKEN or not request.is_json):
        return "Session expired",403

@app.after_request
def secure(response):
    response.headers.update({"Content-Security-Policy":"default-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'",
                             "Cache-Control":"no-store","X-Content-Type-Options":"nosniff"})
    return response

@app.get("/")
def home():
    return (Path(__file__).parent/"index.html").read_text(encoding="utf8").replace("SESSION_KEY",TOKEN)

@app.get("/<name>")
def asset(name):
    if name in ("engine.js","lab.js","dashboard.js","style.css"):
        return send_from_directory(app.root_path,name)
    return "",404

@app.post("/<op>")
def api(op):
    try:
        d = json.loads(request.get_data(), object_pairs_hook=unique_fields)
        root = roots[d["repo"]]
        if op=="context":
            return jsonify(repos=list(roots),commits=revisions(root),cases=cases if d["repo"]=="Demo" else {})
        if op=="lab" and d["repo"]=="Demo":
            return jsonify({k:tree(root,v,["settings.json"]) for k,v in cases.items()})
        if op=="history":
            with sqlite3.connect(DB) as db:
                db.execute("CREATE TABLE IF NOT EXISTS reviews(repo TEXT, record TEXT)")
                if "save" in d:
                    record = d["save"]
                    if not isinstance(record,dict) or len(json.dumps(record))>200000:
                        raise ValueError()
                    db.execute("INSERT INTO reviews VALUES(?,?)",(d["repo"],json.dumps(record)))
                return jsonify([json.loads(r[0]) for r in db.execute(
                    "SELECT record FROM reviews WHERE repo=? ORDER BY rowid DESC LIMIT 20",(d["repo"],))])
        a,z = d["base"],d["candidate"]
        if not all(re.fullmatch("[0-9a-f]{40}",v) and v in revisions(root) for v in (a,z)):
            raise ValueError()
        if op=="changes":
            return jsonify([tree(root,v,[]) for v in (a,z)])
        ticket = d.pop("ticket",None)
        digest = hashlib.sha256(json.dumps(d,sort_keys=True).encode()).hexdigest()
        with lock:
            if op=="preview":
                key = secrets.token_hex(24)
                tickets.clear()
                tickets[key] = digest,time.monotonic()+300
                return jsonify(ticket=key)
            if op!="run":
                raise ValueError()
            expected,end = tickets.pop(ticket,("",0))
            if digest!=expected or time.monotonic()>end:
                return "Expired or changed preview",409
        paths = set(d["paths"])
        if len(paths)>40:
            raise ValueError()
        return jsonify([tree(root,v,paths) for v in (a,z)])
    except Exception:
        return "Invalid input, unavailable revision, unsupported tree or read limit reached",400

if __name__=="__main__":
    demo()
    for arg in sys.argv[1:]:
        root = Path(arg).resolve(strict=True)
        if not (root/".git").is_dir() or (root/".git").is_symlink() or getattr(root/".git","is_junction",lambda:False)():
            raise SystemExit("Select a normal clone root")
        revisions(root)
        roots["Local-"+hashlib.sha256(str(root).encode()).hexdigest()[:10]] = root
    print("Open http://"+HOST,flush=True)
    serve(app,host="127.0.0.1",port=8765,threads=2,max_request_body_size=300000)
