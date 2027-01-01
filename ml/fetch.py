"""Fetch selected numbered sources from data/manifests/urls.txt; never check raw inputs in."""

import sys, subprocess, hashlib, json
from pathlib import Path

raw = Path("data/raw")
urls = Path("data/manifests/urls.txt").read_text().splitlines()


def digest(p):
    with p.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


def report():
    paths = [(str(i), url) for i, url in enumerate(urls, 1)] + [
        (f"{i}.nc", f"https://imdpune.gov.in/cmpg/Griddata/RF25.php POST RF25={i}")
        for i in range(2022, 2026)
    ]
    return {
        name: dict(url=url, bytes=p.stat().st_size, sha256=digest(p))
        for name, url in paths
        if (p := raw / name).exists()
    }


if __name__ == "__main__":
    raw.mkdir(parents=True, exist_ok=True)
    for name in sys.argv[1:]:
        if name == "manifest":
            Path("data/manifests/files.json").write_text(json.dumps(report(), indent=2))
            continue
        if name == "verify":
            problems = []
            for k, v in json.loads(
                Path("data/manifests/files.json").read_text()
            ).items():
                if not (raw / k).exists() or digest(raw / k) != v["sha256"]:
                    problems.append(k)
            if problems:
                raise SystemExit("Changed or missing files: " + ", ".join(problems))
            print("All source hashes matched")
            continue
        args = (
            [
                "-d",
                "RF25=" + str(int(name[:4])),
                "https://imdpune.gov.in/cmpg/Griddata/RF25.php",
            ]
            if name.endswith(".nc")
            else [urls[int(name) - 1]]
        )
        subprocess.run(
            [
                "curl",
                "-fsSL",
                "--retry",
                "2",
                *args,
                "-o",
                str(raw / (name + ".partial")),
            ],
            check=True,
        )
        (raw / (name + ".partial")).replace(raw / name)
