"""Build a platform-native bundle in an isolated directory and test the ZIP."""

import hashlib
import os
from pathlib import Path
import platform
import shutil
import subprocess
import sys
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[1]
NAME = "DecisionTrace"
EXE = NAME + (".exe" if os.name == "nt" else "")
ASSETS = [
    "templates/index.html",
    "cases.json",
    "cases-extra.json",
    *(
        "static/" + f
        for f in (
            "icon.svg",
            "style.css",
            "ui.js",
            "review.js",
            "languages.js",
            "preferences.js",
        )
    ),
]


def main():
    if not shutil.which("git"):
        raise SystemExit("Install Git before packaging.")
    artifact = f"{NAME}-{platform.system()}-{platform.machine()}.zip"
    with tempfile.TemporaryDirectory(prefix="DT build ") as work:
        directory = Path(work)
        args = [
            sys.executable,
            "-m",
            "PyInstaller",
            "--clean",
            "--onedir",
            "--noupx",
            "--name",
            NAME,
            "--log-level",
            "WARN",
        ]
        for asset in ASSETS:
            args.extend(
                ["--add-data", f"{ROOT / asset}:{Path(asset).parent.as_posix()}"]
            )
        subprocess.run([*args, str(ROOT / "app.py")], cwd=directory, check=True)
        folder = directory / "dist" / NAME
        (folder / "START.txt").write_text(
            "Extract the whole folder. Install Git. Launch "
            + EXE
            + " and keep its console open. Open http://127.0.0.1:8765 if needed.\n"
            "Use judge / trace for the synthetic demo. This is a public demo selector.\n"
            "Only use trusted developer-owned clones. Stop with Ctrl+C.\n",
            encoding="utf-8",
        )
        with zipfile.ZipFile(
            directory / artifact, "w", zipfile.ZIP_DEFLATED
        ) as archive:
            for item in sorted(folder.rglob("*")):
                if item.is_file():
                    archive.write(item, item.relative_to(folder.parent))
        dest = directory / "clean extraction"
        with zipfile.ZipFile(directory / artifact) as archive:
            if archive.testzip():
                raise RuntimeError("Damaged archive")
            archive.extractall(dest)
            if os.name != "nt":
                for member in archive.infolist():
                    if member.external_attr >> 16 & 0o111:
                        (dest / member.filename).chmod(0o755)
        subprocess.run(
            [
                sys.executable,
                str(ROOT / "tools/check_release.py"),
                "--binary",
                str(dest / NAME / EXE),
            ],
            cwd=dest,
            check=True,
        )
        out = ROOT / "dist"
        out.mkdir(exist_ok=True)
        final = out / artifact
        shutil.copyfile(directory / artifact, final)
        checksum = hashlib.sha256(final.read_bytes()).hexdigest()
        (out / (artifact + ".sha256")).write_text(
            checksum + "  " + artifact + "\n", encoding="ascii"
        )
        print("Verified", artifact, checksum)


if __name__ == "__main__":
    main()
