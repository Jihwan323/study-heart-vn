#!/usr/bin/env python3
"""Package study_romance_vn/ into a clean distributable release ZIP (stdlib only)."""

from __future__ import annotations

import argparse
import json
from pathlib import Path
import sys
import zipfile


TOOLS_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = TOOLS_DIR.parent
DEFAULT_OUTPUT_ZIP = PROJECT_ROOT.parent / "study_romance_vn_release.zip"

EXCLUDED_DIR_NAMES = {"__pycache__", ".pytest_cache", ".git", ".venv", "venv"}
EXCLUDED_FILE_NAMES = {"nul"}
EXCLUDED_SUFFIXES = {".pyc", ".pyo", ".log"}


def should_exclude(rel_path: Path) -> bool:
    parts = rel_path.parts
    for part in parts:
        if part in EXCLUDED_DIR_NAMES:
            return True
    name = rel_path.name
    if name.lower() in EXCLUDED_FILE_NAMES:
        return True
    if rel_path.suffix.lower() in EXCLUDED_SUFFIXES:
        return True
    # Exclude runtime SQLite databases & WAL files under data/
    if len(parts) >= 2 and parts[0] == "data" and (
        name.endswith(".db") or name.endswith(".db-wal") or name.endswith(".db-shm")
    ):
        return True
    return False


def build_release_zip(
    project_root: Path = PROJECT_ROOT,
    output_zip: Path = DEFAULT_OUTPUT_ZIP,
) -> dict:
    project_root = Path(project_root).resolve()
    output_zip = Path(output_zip).resolve()
    output_zip.parent.mkdir(parents=True, exist_ok=True)

    root_folder_name = project_root.name
    file_count = 0

    with zipfile.ZipFile(output_zip, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for item in sorted(project_root.rglob("*")):
            if not item.is_file():
                continue
            rel = item.relative_to(project_root)
            if should_exclude(rel):
                continue
            arcname = f"{root_folder_name}/{rel.as_posix()}"
            zf.write(item, arcname=arcname)
            file_count += 1

    size_bytes = output_zip.stat().st_size
    return {
        "zip_path": str(output_zip),
        "file_count": file_count,
        "size_bytes": size_bytes,
    }


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Create release zip for study_romance_vn.")
    parser.add_argument(
        "--output",
        default=str(DEFAULT_OUTPUT_ZIP),
        help="Destination zip path",
    )
    args = parser.parse_args(argv)
    summary = build_release_zip(PROJECT_ROOT, Path(args.output))
    print(json.dumps(summary, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
