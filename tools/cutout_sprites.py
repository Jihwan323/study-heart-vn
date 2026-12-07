#!/usr/bin/env python3
"""Pure Python + Pillow sprite background cutout tool (no numpy).

Usage:
    python tools/cutout_sprites.py <input_file_or_dir>
"""

from __future__ import annotations

import argparse
from collections import deque
import json
import math
from pathlib import Path
import sys

from PIL import Image


SUPPORTED_EXTS = {".png", ".jpg", ".jpeg", ".webp"}


def _median_rgb(samples: list[tuple[int, int, int]]) -> tuple[int, int, int]:
    rs = sorted(c[0] for c in samples)
    gs = sorted(c[1] for c in samples)
    bs = sorted(c[2] for c in samples)
    mid = len(samples) // 2
    if len(samples) % 2 == 0 and len(samples) >= 2:
        return (
            (rs[mid - 1] + rs[mid]) // 2,
            (gs[mid - 1] + gs[mid]) // 2,
            (bs[mid - 1] + bs[mid]) // 2,
        )
    return (rs[mid], gs[mid], bs[mid])


def _is_green_chroma(r: int, g: int, b: int) -> bool:
    return g > r + 25 and g > b + 25


def cutout_image(src_path: Path, dst_path: Path | None = None) -> dict:
    """Remove green chroma or uniform backdrop from an image and save RGBA PNG."""
    if dst_path is None:
        dst_path = src_path.with_suffix(".png")

    with Image.open(src_path) as im:
        rgba = im.convert("RGBA")

    w, h = rgba.size
    if w < 6 or h < 6:
        raise ValueError(f"Image too small ({w}x{h}): {src_path}")

    raw = bytearray(rgba.tobytes())

    # Sample 4 corners: (2,2), (w-3,2), (2,h-3), (w-3,h-3)
    corner_coords = [
        (min(2, w - 1), min(2, h - 1)),
        (max(0, w - 3), min(2, h - 1)),
        (min(2, w - 1), max(0, h - 3)),
        (max(0, w - 3), max(0, h - 3)),
    ]
    samples = []
    for cx, cy in corner_coords:
        off = (cy * w + cx) * 4
        samples.append((raw[off], raw[off + 1], raw[off + 2]))

    mr, mg, mb = _median_rgb(samples)
    green_mode = _is_green_chroma(mr, mg, mb) or (
        sum(1 for r, g, b in samples if _is_green_chroma(r, g, b)) >= 2
    )
    dist_sq_limit = (72 * 72) if green_mode else (42 * 42)

    def is_bg_pixel(idx: int) -> bool:
        off = idx * 4
        a = raw[off + 3]
        if a == 0:
            return True
        r = raw[off]
        g = raw[off + 1]
        b = raw[off + 2]
        if green_mode and g > r + 25 and g > b + 25:
            return True
        dr = r - mr
        dg = g - mg
        db = b - mb
        return (dr * dr + dg * dg + db * db) < dist_sq_limit

    total = w * h
    bg_mask = bytearray(total)
    queue: deque[int] = deque()

    # Seed 4 edges
    for x in range(w):
        top_idx = x
        if not bg_mask[top_idx] and is_bg_pixel(top_idx):
            bg_mask[top_idx] = 1
            queue.append(top_idx)
        bot_idx = (h - 1) * w + x
        if not bg_mask[bot_idx] and is_bg_pixel(bot_idx):
            bg_mask[bot_idx] = 1
            queue.append(bot_idx)

    for y in range(1, h - 1):
        left_idx = y * w
        if not bg_mask[left_idx] and is_bg_pixel(left_idx):
            bg_mask[left_idx] = 1
            queue.append(left_idx)
        right_idx = y * w + (w - 1)
        if not bg_mask[right_idx] and is_bg_pixel(right_idx):
            bg_mask[right_idx] = 1
            queue.append(right_idx)

    # 4-way BFS flood-fill
    while queue:
        idx = queue.popleft()
        x = idx % w
        y = idx // w

        if x > 0:
            n = idx - 1
            if not bg_mask[n] and is_bg_pixel(n):
                bg_mask[n] = 1
                queue.append(n)
        if x + 1 < w:
            n = idx + 1
            if not bg_mask[n] and is_bg_pixel(n):
                bg_mask[n] = 1
                queue.append(n)
        if y > 0:
            n = idx - w
            if not bg_mask[n] and is_bg_pixel(n):
                bg_mask[n] = 1
                queue.append(n)
        if y + 1 < h:
            n = idx + w
            if not bg_mask[n] and is_bg_pixel(n):
                bg_mask[n] = 1
                queue.append(n)

    # Clear background alpha
    for idx in range(total):
        if bg_mask[idx]:
            off = idx * 4
            raw[off + 3] = 0

    # Pass 2: Enclosed vivid chroma-green pockets (e.g., arm-waist gaps) when backdrop is green
    pockets_cleared = 0
    if green_mode:
        visited_pocket = bytearray(total)

        def is_vivid_green(p_idx: int) -> bool:
            p_off = p_idx * 4
            if raw[p_off + 3] == 0:
                return False
            pr = raw[p_off]
            pg = raw[p_off + 1]
            pb = raw[p_off + 2]
            max_rb = pr if pr >= pb else pb
            return pg >= 175 and (pg - max_rb) >= 75 and pr <= 125 and pb <= 125

        for start_idx in range(total):
            if bg_mask[start_idx] or visited_pocket[start_idx]:
                continue
            if not is_vivid_green(start_idx):
                continue
            visited_pocket[start_idx] = 1
            comp = [start_idx]
            pq: deque[int] = deque([start_idx])
            while pq:
                cur = pq.popleft()
                cx = cur % w
                cy = cur // w
                if cx > 0:
                    nb = cur - 1
                    if not bg_mask[nb] and not visited_pocket[nb] and is_vivid_green(nb):
                        visited_pocket[nb] = 1
                        comp.append(nb)
                        pq.append(nb)
                if cx + 1 < w:
                    nb = cur + 1
                    if not bg_mask[nb] and not visited_pocket[nb] and is_vivid_green(nb):
                        visited_pocket[nb] = 1
                        comp.append(nb)
                        pq.append(nb)
                if cy > 0:
                    nb = cur - w
                    if not bg_mask[nb] and not visited_pocket[nb] and is_vivid_green(nb):
                        visited_pocket[nb] = 1
                        comp.append(nb)
                        pq.append(nb)
                if cy + 1 < h:
                    nb = cur + w
                    if not bg_mask[nb] and not visited_pocket[nb] and is_vivid_green(nb):
                        visited_pocket[nb] = 1
                        comp.append(nb)
                        pq.append(nb)
            if len(comp) >= 12:
                pockets_cleared += 1
                for p_idx in comp:
                    bg_mask[p_idx] = 1
                    raw[p_idx * 4 + 3] = 0

    # 1px edge despill & alpha soften (0.65) on border adjacent to transparent (exterior + pocket edges)
    for y in range(h):
        row_off = y * w
        for x in range(w):
            idx = row_off + x
            if bg_mask[idx]:
                continue
            off = idx * 4
            if raw[off + 3] == 0:
                continue

            adj_transparent = (
                (x > 0 and raw[(idx - 1) * 4 + 3] == 0)
                or (x + 1 < w and raw[(idx + 1) * 4 + 3] == 0)
                or (y > 0 and raw[(idx - w) * 4 + 3] == 0)
                or (y + 1 < h and raw[(idx + w) * 4 + 3] == 0)
            )
            if adj_transparent:
                r = raw[off]
                g = raw[off + 1]
                b = raw[off + 2]
                max_rb = r if r >= b else b
                if g > max_rb:
                    raw[off + 1] = max_rb
                raw[off + 3] = int(round(raw[off + 3] * 0.65))

    out_img = Image.frombytes("RGBA", (w, h), bytes(raw))

    # Find opaque bounding box to horizontally autocrop and keep bottom edge flush
    bbox = out_img.getbbox()
    if bbox is not None:
        min_x, min_y, max_x, max_y = bbox
        # Crop horizontally to subject, keep top tightly or reasonably trimmed,
        # and make bottom edge flush at max_y.
        out_img = out_img.crop((min_x, min_y, max_x, max_y))

    cw, ch = out_img.size
    max_height = 1100
    if ch > max_height:
        scale = max_height / float(ch)
        new_w = max(1, int(round(cw * scale)))
        new_h = max_height
        out_img = out_img.resize((new_w, new_h), Image.Resampling.LANCZOS)

    # Ensure minimum 512px width/height if needed for asset verification
    fw, fh = out_img.size
    if fw < 512:
        padded = Image.new("RGBA", (512, fh), (0, 0, 0, 0))
        paste_x = (512 - fw) // 2
        padded.paste(out_img, (paste_x, 0))
        out_img = padded
        fw, fh = out_img.size

    dst_path.parent.mkdir(parents=True, exist_ok=True)
    out_img.save(dst_path, format="PNG")

    alpha_bytes = out_img.getchannel("A").tobytes()
    transparent_count = alpha_bytes.count(0)
    transparent_ratio = round(transparent_count / float(fw * fh), 4)
    ok = 0.15 <= transparent_ratio <= 0.85

    return {
        "file": str(dst_path),
        "width": fw,
        "height": fh,
        "transparent_ratio": transparent_ratio,
        "ok": ok,
        "green_chroma": green_mode,
        "pockets_cleared": pockets_cleared,
    }


def collect_targets(target: Path) -> list[Path]:
    if target.is_file():
        return [target]
    if target.is_dir():
        files = [
            p
            for p in sorted(target.iterdir())
            if p.is_file() and p.suffix.lower() in SUPPORTED_EXTS
        ]
        return files
    raise FileNotFoundError(f"Input path does not exist: {target}")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Remove green-screen or flat backdrop from sprite images (pure Pillow)."
    )
    parser.add_argument("input_or_dir", help="Path to a sprite image or directory of images")
    args = parser.parse_args(argv)

    target = Path(args.input_or_dir)
    try:
        files = collect_targets(target)
    except FileNotFoundError as exc:
        print(json.dumps({"error": str(exc)}, ensure_ascii=False))
        return 1

    if not files:
        print(json.dumps({"error": f"No supported image files found in {target}"}, ensure_ascii=False))
        return 1

    results = []
    all_ok = True
    for src in files:
        stats = cutout_image(src)
        results.append(stats)
        if not stats["ok"]:
            all_ok = False
        print(json.dumps(stats, ensure_ascii=False))

    if len(results) > 1:
        print(
            json.dumps(
                {
                    "summary": True,
                    "processed": len(results),
                    "all_ok": all_ok,
                },
                ensure_ascii=False,
            )
        )
    return 0 if all_ok else 2


if __name__ == "__main__":
    sys.exit(main())
