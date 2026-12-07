#!/usr/bin/env python3
"""Verify all 78 required PNG assets exist under public/assets/ and meet quality checks."""

from __future__ import annotations

import json
from pathlib import Path
import sys

from PIL import Image


PROJECT_ROOT = Path(__file__).resolve().parent.parent
ASSETS_ROOT = PROJECT_ROOT / "public" / "assets"

UI_ASSETS = [
    "ui/title_youth.png",
    "ui/title_adult.png",
]

BG_ASSETS = [
    "bg/youth_classroom_morning.png",
    "bg/youth_library_afternoon.png",
    "bg/youth_rooftop_sunset.png",
    "bg/youth_cafe_study.png",
    "bg/youth_room_night.png",
    "bg/youth_exam_hall.png",
    "bg/adult_lounge_night.png",
    "bg/adult_bar_velvet.png",
    "bg/adult_office_dusk.png",
    "bg/adult_apartment_late.png",
    "bg/adult_library_rain.png",
    "bg/adult_hotel_terrace.png",
    "bg/event_gyeongju_night.png",
    "bg/event_amusement_park.png",
    "bg/event_alley_crisis.png",
    "bg/event_penthouse_storm.png",
    "bg/jp_tokyo_cafe_sakura.png",
    "bg/jp_kyoto_shrine_lantern.png",
    "bg/jp_shibuya_sunset_station.png",
    "bg/jp_aoyama_jazz_bar.png",
    "bg/jp_ginza_vip_lounge.png",
    "bg/jp_asakusa_street_dusk.png",
    "bg/jp_osaka_dotonbori_night.png",
    "bg/jp_ramen_yokocho_warm.png",
    "bg/kr_gyeongbokgung_night.png",
    "bg/kr_national_museum.png",
    "bg/kr_hanok_scholar_study.png",
    "bg/study_global_airport_lounge.png",
    "bg/study_tech_lab_neon.png",
    "bg/study_finance_skyline.png",
    "bg/study_economics_trading_hall.png",
    "bg/study_library_sunlit_atrium.png",
]

SPRITE_ASSETS = [
    "sprites/youth_f1_seoyeon.png",
    "sprites/youth_f2_harin.png",
    "sprites/youth_f3_yuna.png",
    "sprites/youth_f4_sia.png",
    "sprites/youth_f5_jiwoo.png",
    "sprites/youth_bf_m_minjae.png",
    "sprites/youth_m1_dohyun.png",
    "sprites/youth_m2_taeyang.png",
    "sprites/youth_m3_seojun.png",
    "sprites/youth_m4_eunwoo.png",
    "sprites/youth_m5_hyunjin.png",
    "sprites/youth_bf_f_sujin.png",
    "sprites/adult_f1_serin.png",
    "sprites/adult_f2_yujin.png",
    "sprites/adult_f3_chaeun.png",
    "sprites/adult_f4_irene.png",
    "sprites/adult_f5_soyeon.png",
    "sprites/adult_bf_m_geonwoo.png",
    "sprites/adult_m1_jaehyun.png",
    "sprites/adult_m2_siwoo.png",
    "sprites/adult_m3_minhyuk.png",
    "sprites/adult_m4_jungwon.png",
    "sprites/adult_m5_taehyun.png",
    "sprites/adult_bf_f_jiyeon.png",
]

CG_ASSETS = (
    [f"cg/youth_f{i}_cg.png" for i in range(1, 6)]
    + [f"cg/youth_m{i}_cg.png" for i in range(1, 6)]
    + [f"cg/adult_f{i}_cg.png" for i in range(1, 6)]
    + [f"cg/adult_m{i}_cg.png" for i in range(1, 6)]
)

ALL_ASSETS = UI_ASSETS + BG_ASSETS + SPRITE_ASSETS + CG_ASSETS


def verify_all(assets_root: Path = ASSETS_ROOT) -> tuple[bool, list[dict]]:
    results = []
    all_passed = True

    for rel_path in ALL_ASSETS:
        full_path = assets_root / rel_path
        is_sprite = rel_path.startswith("sprites/")
        entry = {"asset": rel_path, "ok": False}

        if not full_path.is_file():
            entry["error"] = "missing"
            results.append(entry)
            all_passed = False
            continue

        try:
            with Image.open(full_path) as im:
                if im.format != "PNG":
                    entry["error"] = f"invalid format: {im.format}"
                    results.append(entry)
                    all_passed = False
                    continue

                w, h = im.size
                entry["width"] = w
                entry["height"] = h
                entry["mode"] = im.mode

                if min(w, h) < 512:
                    entry["error"] = f"dimension below 512px ({w}x{h})"
                    results.append(entry)
                    all_passed = False
                    continue

                if is_sprite:
                    if im.mode != "RGBA":
                        entry["error"] = f"sprite must be RGBA, got {im.mode}"
                        results.append(entry)
                        all_passed = False
                        continue
                    alpha = im.getchannel("A").tobytes()
                    t_ratio = round(alpha.count(0) / float(w * h), 4)
                    entry["transparent_ratio"] = t_ratio
                    if not (0.15 <= t_ratio <= 0.85):
                        entry["error"] = f"transparent_ratio {t_ratio} out of [0.15, 0.85]"
                        results.append(entry)
                        all_passed = False
                        continue

                entry["ok"] = True
        except Exception as exc:
            entry["error"] = f"unreadable image: {exc}"
            all_passed = False

        results.append(entry)

    return all_passed, results


def main() -> int:
    passed, results = verify_all()
    failed = [r for r in results if not r["ok"]]
    summary = {
        "total_expected": len(ALL_ASSETS),
        "passed": len(results) - len(failed),
        "failed": len(failed),
        "all_passed": passed,
    }
    print(json.dumps(summary, ensure_ascii=False))
    for item in failed:
        print(json.dumps(item, ensure_ascii=False))
    return 0 if passed else 1


if __name__ == "__main__":
    sys.exit(main())
