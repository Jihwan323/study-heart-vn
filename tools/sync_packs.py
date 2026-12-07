#!/usr/bin/env python3
"""Single-source-of-truth sync tool from backend.demo_packs to Worker JS and static templates."""

from __future__ import annotations

import gzip
import json
from pathlib import Path
import shutil
import subprocess
import sys

TOOLS_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = TOOLS_DIR.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from backend import demo_packs  # noqa: E402

WORKER_DEMO_PACKS_JS = PROJECT_ROOT / "cloudflare_worker" / "src" / "demo_packs.js"
PUBLIC_BUILTIN_PACKS_JSON = PROJECT_ROOT / "public" / "data" / "builtin_packs.json"
PUBLIC_TEMPLATES_DIR = PROJECT_ROOT / "public" / "templates"
ROOT_TEMPLATES_DIR = PROJECT_ROOT / "templates"

ADULT_DERIVATIONS = [
    (
        "KOREAN_HISTORY_ADULT_PACK",
        "KOREAN_HISTORY_YOUTH_PACK",
        "korean_history_adult_pack",
        demo_packs.KOREAN_HISTORY_ADULT_PACK["title"],
        demo_packs.KOREAN_HISTORY_ADULT_PACK["subject"],
        "kh_",
        "akh_",
    ),
    (
        "JAPANESE_N5_ADULT_PACK",
        "JAPANESE_N5_YOUTH_PACK",
        "japanese_n5_adult_pack",
        demo_packs.JAPANESE_N5_ADULT_PACK["title"],
        demo_packs.JAPANESE_N5_ADULT_PACK["subject"],
        "jp_",
        "ajp_",
    ),
    (
        "JAPANESE_N4_ADULT_PACK",
        "JAPANESE_N4_YOUTH_PACK",
        "japanese_n4_adult_pack",
        demo_packs.JAPANESE_N4_ADULT_PACK["title"],
        demo_packs.JAPANESE_N4_ADULT_PACK["subject"],
        "jp4_",
        "ajp4_",
    ),
    (
        "JAPANESE_N3_ADULT_PACK",
        "JAPANESE_N3_YOUTH_PACK",
        "japanese_n3_adult_pack",
        demo_packs.JAPANESE_N3_ADULT_PACK["title"],
        demo_packs.JAPANESE_N3_ADULT_PACK["subject"],
        "jp3_",
        "ajp3_",
    ),
    (
        "ENGLISH_TOEIC_ADULT_PACK",
        "ENGLISH_TOEIC_YOUTH_PACK",
        "english_toeic_adult_pack",
        demo_packs.ENGLISH_TOEIC_ADULT_PACK["title"],
        demo_packs.ENGLISH_TOEIC_ADULT_PACK["subject"],
        "eng_",
        "aeng_",
    ),
    (
        "CS_AI_ADULT_PACK",
        "CS_AI_YOUTH_PACK",
        "cs_ai_adult_pack",
        demo_packs.CS_AI_ADULT_PACK["title"],
        demo_packs.CS_AI_ADULT_PACK["subject"],
        "cs_",
        "acs_",
    ),
    (
        "ECONOMICS_FINANCE_ADULT_PACK",
        "ECONOMICS_FINANCE_YOUTH_PACK",
        "economics_finance_adult_pack",
        demo_packs.ECONOMICS_FINANCE_ADULT_PACK["title"],
        demo_packs.ECONOMICS_FINANCE_ADULT_PACK["subject"],
        "econ_",
        "aecon_",
    ),
    (
        "JAPANESE_TRAVEL_ADULT_PACK",
        "JAPANESE_TRAVEL_YOUTH_PACK",
        "japanese_travel_adult_pack",
        demo_packs.JAPANESE_TRAVEL_ADULT_PACK["title"],
        demo_packs.JAPANESE_TRAVEL_ADULT_PACK["subject"],
        "jpt_",
        "ajpt_",
    ),
]

INLINE_EXPORTS = [
    ("DEMO_YOUTH_PACK", demo_packs.DEMO_YOUTH_PACK),
    ("DEMO_ADULT_PACK", demo_packs.DEMO_ADULT_PACK),
    ("KOREAN_HISTORY_YOUTH_PACK", demo_packs.KOREAN_HISTORY_YOUTH_PACK),
    ("JAPANESE_N5_YOUTH_PACK", demo_packs.JAPANESE_N5_YOUTH_PACK),
    ("JAPANESE_N4_YOUTH_PACK", demo_packs.JAPANESE_N4_YOUTH_PACK),
    ("JAPANESE_N3_YOUTH_PACK", demo_packs.JAPANESE_N3_YOUTH_PACK),
    ("ENGLISH_TOEIC_YOUTH_PACK", demo_packs.ENGLISH_TOEIC_YOUTH_PACK),
    ("CS_AI_YOUTH_PACK", demo_packs.CS_AI_YOUTH_PACK),
    ("ECONOMICS_FINANCE_YOUTH_PACK", demo_packs.ECONOMICS_FINANCE_YOUTH_PACK),
    ("JAPANESE_TRAVEL_YOUTH_PACK", demo_packs.JAPANESE_TRAVEL_YOUTH_PACK),
]

ALL_EXPORT_NAMES = [
    "DEMO_YOUTH_PACK",
    "DEMO_ADULT_PACK",
    "KOREAN_HISTORY_YOUTH_PACK",
    "KOREAN_HISTORY_ADULT_PACK",
    "JAPANESE_N5_YOUTH_PACK",
    "JAPANESE_N5_ADULT_PACK",
    "JAPANESE_N4_YOUTH_PACK",
    "JAPANESE_N4_ADULT_PACK",
    "JAPANESE_N3_YOUTH_PACK",
    "JAPANESE_N3_ADULT_PACK",
    "ENGLISH_TOEIC_YOUTH_PACK",
    "ENGLISH_TOEIC_ADULT_PACK",
    "CS_AI_YOUTH_PACK",
    "CS_AI_ADULT_PACK",
    "ECONOMICS_FINANCE_YOUTH_PACK",
    "ECONOMICS_FINANCE_ADULT_PACK",
    "JAPANESE_TRAVEL_YOUTH_PACK",
    "JAPANESE_TRAVEL_ADULT_PACK",
]


def _find_node_bin() -> str | None:
    node = shutil.which("node")
    if node:
        return node
    fallback = Path(r"C:\Users\dell\Documents\Sites-Cloudflare-Migration\tools\node-v24.22.3-win-x64\node.exe")
    return str(fallback) if fallback.is_file() else None


def build_worker_demo_packs_js() -> str:
    """Build a compact ES module sharing Adult variants via deriveAdult()."""
    lines = [
        "// Auto-exported from backend/demo_packs.py via tools/sync_packs.py",
        "function deriveAdult(yp,id,title,subject,ypfx,apfx){",
        "return{id,title,subject,target_mode:'adult',source_type:'builtin',is_builtin:true,total_days:yp.total_days||14,",
        "concepts:yp.concepts.map((c)=>({...c,id:apfx+c.id.slice(ypfx.length)})),",
        "questions:yp.questions.map((q)=>({...q,id:apfx+q.id.slice(ypfx.length),concept_id:apfx+q.concept_id.slice(ypfx.length)}))};",
        "}",
    ]
    for const_name, pack in INLINE_EXPORTS:
        compact_json = json.dumps(pack, ensure_ascii=False, separators=(",", ":"))
        lines.append(f"export const {const_name}={compact_json};")

    for const_name, youth_name, adult_id, title, subject, ypfx, apfx in ADULT_DERIVATIONS:
        args = ",".join(
            [
                youth_name,
                json.dumps(adult_id, ensure_ascii=False),
                json.dumps(title, ensure_ascii=False),
                json.dumps(subject, ensure_ascii=False),
                json.dumps(ypfx, ensure_ascii=False),
                json.dumps(apfx, ensure_ascii=False),
            ]
        )
        lines.append(f"export const {const_name}=deriveAdult({args});")

    lines.append(f"export const BUILTIN_PACKS=[{','.join(ALL_EXPORT_NAMES)}];")
    return "\n".join(lines) + "\n"


def build_builtin_packs_payload() -> dict:
    """Build compact JSON payload for static asset loading (/data/builtin_packs.json)."""
    base_packs = [pack for _name, pack in INLINE_EXPORTS]
    youth_by_const = {name: pack for name, pack in INLINE_EXPORTS}
    derive_rules = [
        [youth_by_const[youth_name]["id"], adult_id, title, subject, ypfx, apfx]
        for _const, youth_name, adult_id, title, subject, ypfx, apfx in ADULT_DERIVATIONS
    ]
    return {
        "version": "v13",
        "base": base_packs,
        "derive": derive_rules,
    }


def sync_all() -> dict:
    js_text = build_worker_demo_packs_js()
    WORKER_DEMO_PACKS_JS.write_text(js_text, encoding="utf-8")
    raw_bytes = js_text.encode("utf-8")
    gz_bytes = gzip.compress(raw_bytes, compresslevel=9)

    builtin_payload = build_builtin_packs_payload()
    PUBLIC_BUILTIN_PACKS_JSON.parent.mkdir(parents=True, exist_ok=True)
    builtin_json_text = json.dumps(builtin_payload, ensure_ascii=False, separators=(",", ":"))
    PUBLIC_BUILTIN_PACKS_JSON.write_text(builtin_json_text, encoding="utf-8")

    node_bin = _find_node_bin()
    if node_bin:
        proc = subprocess.run(
            [node_bin, "--check", str(WORKER_DEMO_PACKS_JS)],
            capture_output=True,
            text=True,
            encoding="utf-8",
            check=False,
        )
        if proc.returncode != 0:
            raise RuntimeError(f"node --check failed: {proc.stderr or proc.stdout}")

    PUBLIC_TEMPLATES_DIR.mkdir(parents=True, exist_ok=True)
    ROOT_TEMPLATES_DIR.mkdir(parents=True, exist_ok=True)

    exported_templates: list[dict] = []
    for fname, meta in demo_packs.STATIC_TEMPLATE_DEFINITIONS.items():
        pack = demo_packs.get_builtin_pack(meta["source_pack_id"])
        if pack is None:
            raise KeyError(f"Unknown source_pack_id: {meta['source_pack_id']}")
        tpl_payload = {
            "title": meta["title"],
            "subject": meta["subject"],
            "target_mode": meta["target_mode"],
            "total_days": pack.get("total_days", 14),
            "concepts": pack["concepts"],
            "questions": pack["questions"],
        }
        tpl_text = json.dumps(tpl_payload, ensure_ascii=False, indent=2) + "\n"
        (PUBLIC_TEMPLATES_DIR / fname).write_text(tpl_text, encoding="utf-8")
        (ROOT_TEMPLATES_DIR / fname).write_text(tpl_text, encoding="utf-8")
        exported_templates.append(
            {
                "file": fname,
                "concepts": len(tpl_payload["concepts"]),
                "questions": len(tpl_payload["questions"]),
            }
        )

    return {
        "builtin_pack_count": len(demo_packs.BUILTIN_PACKS),
        "worker_js": str(WORKER_DEMO_PACKS_JS),
        "worker_js_bytes": len(raw_bytes),
        "worker_js_gzip_bytes": len(gz_bytes),
        "builtin_packs_json": str(PUBLIC_BUILTIN_PACKS_JSON),
        "builtin_packs_json_bytes": len(builtin_json_text.encode("utf-8")),
        "node_checked": bool(node_bin),
        "templates_synced": exported_templates,
    }


def main() -> int:
    summary = sync_all()
    print(json.dumps(summary, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
