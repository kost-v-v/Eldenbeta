#!/usr/bin/env python3
"""Apply a unified diff to index.html only; reject every other target."""
from pathlib import Path
import subprocess
import sys

if len(sys.argv) != 2:
    raise SystemExit("Usage: apply_site_patch.py PATCH_FILE")

patch = Path(sys.argv[1])
if not patch.is_file() or patch.suffix != ".patch":
    raise SystemExit("Refusing: expected an existing .patch file")

data = patch.read_text(encoding="utf-8")
if not data.strip():
    raise SystemExit(f"Refusing empty patch: {patch}")

# Only allow patches that modify index.html. This prevents accidental
# edits to workflow files, credentials, or unrelated repository content.
targets = set()
for line in data.splitlines():
    if line.startswith(("+++ ", "--- ")):
        target = line[4:].split("\t", 1)[0]
        if target == "/dev/null":
            continue
        if target.startswith("a/") or target.startswith("b/"):
            target = target[2:]
        targets.add(target)

if targets != {"index.html"}:
    raise SystemExit(f"Refusing patch targets: {sorted(targets)!r}")

subprocess.run(
    ["git", "apply", "--check", "--", str(patch)],
    check=True,
)
subprocess.run(
    ["git", "apply", "--", str(patch)],
    check=True,
)
print(f"Successfully applied {patch}")
