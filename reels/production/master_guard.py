"""Verify an append-only update against an exact authoritative Git blob."""
import argparse
import hashlib
import json
import subprocess
from pathlib import Path


def exact_append(original, revised):
    if not original:
        raise ValueError("The authoritative original is empty or unavailable")
    if len(revised) <= len(original) or not revised.startswith(original):
        raise ValueError("The updated master must extend the authoritative original byte for byte")
    return {key: {"bytes": len(data), "sha256": hashlib.sha256(data).hexdigest()}
            for key, data in (("original", original), ("revised", revised))}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("baseline", help="Authoritative Git revision containing REELS_MASTER_SPEC.md")
    parser.add_argument("revised", type=Path)
    args = parser.parse_args()
    base = subprocess.run(["git", "show", f"{args.baseline}:REELS_MASTER_SPEC.md"], capture_output=True)
    if base.returncode:
        raise SystemExit(f"Authoritative REELS_MASTER_SPEC.md is unavailable at {args.baseline}")
    print(json.dumps(exact_append(base.stdout, args.revised.read_bytes()), indent=2))


if __name__ == "__main__":
    main()
