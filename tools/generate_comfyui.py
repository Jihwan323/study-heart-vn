#!/usr/bin/env python3
"""ComfyUI batch asset generator for Study Romance VN (Python stdlib only).

Reads tools/art_prompts_youth.json and/or tools/art_prompts_adult.json,
submits ComfyUI API workflows, downloads outputs to public/assets/, and runs
tools/cutout_sprites.py on generated character sprites.
"""

from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request


TOOLS_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = TOOLS_DIR.parent
ASSETS_ROOT = PROJECT_ROOT / "public" / "assets"
CUTOUT_SCRIPT = TOOLS_DIR / "cutout_sprites.py"

DEFAULT_NEGATIVE = (
    "lowres, bad anatomy, bad hands, text, watermark, signature, logo, "
    "ui frame, speech bubble, blurry, jpeg artifacts"
)

MODE_PROMPT_FILES = {
    "youth": TOOLS_DIR / "art_prompts_youth.json",
    "adult": TOOLS_DIR / "art_prompts_adult.json",
}


def resolution_for_kind(kind: str) -> tuple[int, int]:
    """Return (width, height) for asset kind."""
    clean = (kind or "").strip().lower()
    if clean == "sprite":
        return (832, 1216)
    return (1344, 768)


def deterministic_seed(rel_path: str) -> int:
    """Derive a deterministic 31-bit positive integer seed from rel_path."""
    digest = hashlib.sha256(rel_path.encode("utf-8")).digest()
    return int.from_bytes(digest[:4], "big") & 0x7FFFFFFF


def load_prompt_specs(mode: str = "all", only: str | None = None) -> list[tuple[str, dict]]:
    """Load prompt specs as [(mode_name, spec_dict), ...]."""
    modes = ["youth", "adult"] if mode == "all" else [mode]
    items: list[tuple[str, dict]] = []
    for m in modes:
        path = MODE_PROMPT_FILES.get(m)
        if path is None or not path.is_file():
            raise FileNotFoundError(f"Prompt file missing for mode '{m}': {path}")
        with path.open("r", encoding="utf-8") as fp:
            entries = json.load(fp)
        if not isinstance(entries, list):
            raise ValueError(f"Prompt file must contain a JSON array: {path}")
        for entry in entries:
            rel_path = str(entry.get("rel_path") or "")
            if only and only not in rel_path:
                continue
            items.append((m, entry))
    return items


def build_comfyui_workflow(
    *,
    checkpoint: str,
    positive_prompt: str,
    negative_prompt: str,
    width: int,
    height: int,
    seed: int,
    steps: int = 28,
    cfg: float = 7.0,
    sampler: str = "euler_ancestral",
    filename_prefix: str = "study_romance",
) -> dict:
    """Construct a valid ComfyUI API graph dictionary."""
    return {
        "1": {
            "class_type": "CheckpointLoaderSimple",
            "inputs": {"ckpt_name": checkpoint},
        },
        "2": {
            "class_type": "CLIPTextEncode",
            "inputs": {
                "text": positive_prompt,
                "clip": ["1", 1],
            },
        },
        "3": {
            "class_type": "CLIPTextEncode",
            "inputs": {
                "text": negative_prompt,
                "clip": ["1", 1],
            },
        },
        "4": {
            "class_type": "EmptyLatentImage",
            "inputs": {
                "width": int(width),
                "height": int(height),
                "batch_size": 1,
            },
        },
        "5": {
            "class_type": "KSampler",
            "inputs": {
                "seed": int(seed),
                "steps": int(steps),
                "cfg": float(cfg),
                "sampler_name": sampler,
                "scheduler": "normal",
                "denoise": 1.0,
                "model": ["1", 0],
                "positive": ["2", 0],
                "negative": ["3", 0],
                "latent_image": ["4", 0],
            },
        },
        "6": {
            "class_type": "VAEDecode",
            "inputs": {
                "samples": ["5", 0],
                "vae": ["1", 2],
            },
        },
        "7": {
            "class_type": "SaveImage",
            "inputs": {
                "filename_prefix": filename_prefix,
                "images": ["6", 0],
            },
        },
    }


def _http_get_json(url: str, timeout: int = 30) -> dict:
    req = urllib.request.Request(url, method="GET")
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


def _http_post_json(url: str, payload: dict, timeout: int = 30) -> dict:
    data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=data,
        headers={"Content-Type": "application/json; charset=utf-8"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


def detect_checkpoint(base_url: str) -> str:
    """Query ComfyUI CheckpointLoaderSimple metadata for the first installed checkpoint."""
    info = _http_get_json(f"{base_url.rstrip('/')}/object_info/CheckpointLoaderSimple")
    node_info = info.get("CheckpointLoaderSimple", {})
    ckpt_list = (
        node_info.get("input", {})
        .get("required", {})
        .get("ckpt_name", [[]])[0]
    )
    if not ckpt_list:
        raise RuntimeError("No checkpoints found in ComfyUI CheckpointLoaderSimple.")
    return str(ckpt_list[0])


def poll_history_for_image(
    base_url: str,
    prompt_id: str,
    timeout_seconds: int = 600,
    poll_interval: float = 1.5,
) -> dict:
    """Poll GET {url}/history/{prompt_id} until SaveImage output is available."""
    deadline = time.monotonic() + timeout_seconds
    hist_url = f"{base_url.rstrip('/')}/history/{urllib.parse.quote(prompt_id)}"
    while time.monotonic() < deadline:
        data = _http_get_json(hist_url, timeout=30)
        entry = data.get(prompt_id)
        if entry:
            status_info = entry.get("status", {})
            if status_info.get("status_str") == "error":
                raise RuntimeError(f"ComfyUI execution error for {prompt_id}: {status_info}")
            outputs = entry.get("outputs", {})
            for node_out in outputs.values():
                images = node_out.get("images") or []
                if images:
                    return images[0]
        time.sleep(poll_interval)
    raise TimeoutError(f"Timed out waiting for ComfyUI prompt {prompt_id}")


def download_comfy_image(base_url: str, image_meta: dict, dest_path: Path) -> None:
    """Download generated image via GET {url}/view to dest_path."""
    params = urllib.parse.urlencode(
        {
            "filename": image_meta.get("filename", ""),
            "subfolder": image_meta.get("subfolder", ""),
            "type": image_meta.get("type", "output"),
        }
    )
    view_url = f"{base_url.rstrip('/')}/view?{params}"
    req = urllib.request.Request(view_url, method="GET")
    with urllib.request.urlopen(req, timeout=60) as resp:
        img_bytes = resp.read()
    dest_path.parent.mkdir(parents=True, exist_ok=True)
    dest_path.write_bytes(img_bytes)


def run_cutout_and_check(sprite_path: Path) -> dict:
    """Run tools/cutout_sprites.py on sprite_path and verify alpha ratio 0.15..0.85."""
    proc = subprocess.run(
        [sys.executable, str(CUTOUT_SCRIPT), str(sprite_path)],
        capture_output=True,
        text=True,
        encoding="utf-8",
        check=False,
    )
    last_line = ""
    for line in proc.stdout.strip().splitlines():
        if line.strip():
            last_line = line.strip()
    stats = json.loads(last_line) if last_line else {}
    ratio = stats.get("transparent_ratio")
    if proc.returncode != 0 or not stats.get("ok") or ratio is None or not (0.15 <= ratio <= 0.85):
        raise RuntimeError(
            f"Sprite cutout alpha check failed for {sprite_path} (rc={proc.returncode}): {stats or proc.stderr}"
        )
    return stats


def build_arg_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Generate Study Romance VN assets via ComfyUI API."
    )
    parser.add_argument("--url", default="http://127.0.0.1:8188", help="ComfyUI server URL")
    parser.add_argument(
        "--mode",
        choices=["youth", "adult", "all"],
        default="all",
        help="Which asset prompt pack to process",
    )
    parser.add_argument("--checkpoint", default=None, help="ComfyUI checkpoint filename")
    parser.add_argument("--negative", default=DEFAULT_NEGATIVE, help="Negative prompt")
    parser.add_argument("--steps", type=int, default=28, help="Sampler steps")
    parser.add_argument("--cfg", type=float, default=7.0, help="CFG scale")
    parser.add_argument("--sampler", default="euler_ancestral", help="Sampler name")
    parser.add_argument("--seed", type=int, default=None, help="Fixed seed (optional)")
    parser.add_argument("--only", default=None, help="Substring filter on rel_path")
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Print resolved workflow summary without making network calls",
    )
    return parser


def main(argv: list[str] | None = None) -> int:
    parser = build_arg_parser()
    args = parser.parse_args(argv)

    specs = load_prompt_specs(mode=args.mode, only=args.only)
    if not specs:
        print(json.dumps({"error": "No matching prompt entries found."}, ensure_ascii=False))
        return 1

    if args.dry_run:
        checkpoint = args.checkpoint or "auto-detect-checkpoint"
    else:
        checkpoint = args.checkpoint or detect_checkpoint(args.url)

    dry_items = []
    mode_counts: dict[str, int] = {"youth": 0, "adult": 0}
    mode_success: dict[str, int] = {"youth": 0, "adult": 0}

    for mode_name, entry in specs:
        rel_path = str(entry["rel_path"])
        kind = str(entry.get("kind") or "bg")
        prompt = str(entry["prompt"])
        width, height = resolution_for_kind(kind)
        seed = int(args.seed) if args.seed is not None else deterministic_seed(rel_path)
        prefix = f"study_romance_{Path(rel_path).stem}"

        workflow = build_comfyui_workflow(
            checkpoint=checkpoint,
            positive_prompt=prompt,
            negative_prompt=args.negative,
            width=width,
            height=height,
            seed=seed,
            steps=args.steps,
            cfg=args.cfg,
            sampler=args.sampler,
            filename_prefix=prefix,
        )

        mode_counts[mode_name] = mode_counts.get(mode_name, 0) + 1

        if args.dry_run:
            dry_items.append(
                {
                    "mode": mode_name,
                    "rel_path": rel_path,
                    "kind": kind,
                    "width": width,
                    "height": height,
                    "seed": seed,
                    "checkpoint": checkpoint,
                    "nodes": sorted(workflow.keys()),
                    "workflow": workflow,
                }
            )
            continue

        resp = _http_post_json(f"{args.url.rstrip('/')}/prompt", {"prompt": workflow})
        prompt_id = resp["prompt_id"]
        image_meta = poll_history_for_image(args.url, prompt_id)
        dest_path = ASSETS_ROOT / rel_path
        download_comfy_image(args.url, image_meta, dest_path)

        cutout_stats = None
        if kind == "sprite":
            cutout_stats = run_cutout_and_check(dest_path)

        mode_success[mode_name] = mode_success.get(mode_name, 0) + 1
        print(
            json.dumps(
                {
                    "mode": mode_name,
                    "rel_path": rel_path,
                    "kind": kind,
                    "width": width,
                    "height": height,
                    "seed": seed,
                    "cutout": cutout_stats,
                    "ok": True,
                },
                ensure_ascii=False,
            ),
            flush=True,
        )

    if args.dry_run:
        summary = {
            "dry_run": True,
            "checkpoint": checkpoint,
            "count": len(dry_items),
            "items": dry_items,
        }
        print(json.dumps(summary, ensure_ascii=False))
        return 0

    if not args.only:
        target_modes = ["youth", "adult"] if args.mode == "all" else [args.mode]
        for m in target_modes:
            if mode_counts.get(m, 0) >= 29 and mode_success.get(m, 0) == mode_counts.get(m, 0):
                flag = ASSETS_ROOT / f".placeholder_{m}.flag"
                if flag.is_file():
                    flag.unlink()
                    print(
                        json.dumps(
                            {"removed_placeholder_flag": str(flag)}, ensure_ascii=False
                        )
                    )

    return 0


if __name__ == "__main__":
    sys.exit(main())
