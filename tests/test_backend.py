"""Unit and live HTTP integration tests for Study Romance VN backend."""

from __future__ import annotations

import base64
from datetime import date
import io
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import threading
import unittest
from unittest import mock
import urllib.error
import urllib.parse
import urllib.request
import zipfile

from docx import Document
from PIL import Image, ImageDraw
import pypdfium2 as pdfium

PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from backend import age_gate, db, demo_packs, parser_engine  # noqa: E402
import server as vn_server  # noqa: E402
from tools import cutout_sprites, generate_comfyui, package_release  # noqa: E402


def _http_json(url: str, method: str = "GET", payload: dict | None = None) -> tuple[int, dict]:
    data = None
    headers = {}
    if payload is not None:
        data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        headers["Content-Type"] = "application/json; charset=utf-8"
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            body = resp.read().decode("utf-8")
            return resp.status, json.loads(body) if body else {}
    except urllib.error.HTTPError as exc:
        try:
            body = exc.read().decode("utf-8")
            return exc.code, json.loads(body) if body else {}
        finally:
            exc.close()


def _make_blank_pdf_bytes() -> bytes:
    doc = pdfium.PdfDocument.new()
    doc.new_page(595, 842)
    buf = io.BytesIO()
    doc.save(buf)
    doc.close()
    return buf.getvalue()


def _make_text_pdf_bytes(lines: list[str]) -> bytes:
    """Build a minimal valid PDF containing readable text lines for pypdf."""
    ops = ["BT", "/F1 12 Tf", "50 760 Td"]
    for idx, line in enumerate(lines):
        escaped = line.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")
        if idx > 0:
            ops.append("0 -18 Td")
        ops.append(f"({escaped}) Tj")
    ops.append("ET")
    stream_bytes = "\n".join(ops).encode("latin-1")

    objects = [
        b"1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
        b"2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
        b"3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n",
        b"4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
        f"5 0 obj\n<< /Length {len(stream_bytes)} >>\nstream\n".encode("latin-1")
        + stream_bytes
        + b"\nendstream\nendobj\n",
    ]
    out = bytearray(b"%PDF-1.4\n")
    offsets = [0]
    for obj in objects:
        offsets.append(len(out))
        out.extend(obj)
    xref_start = len(out)
    out.extend(f"xref\n0 {len(objects) + 1}\n".encode("latin-1"))
    out.extend(b"0000000000 65535 f \n")
    for off in offsets[1:]:
        out.extend(f"{off:010d} 00000 n \n".encode("latin-1"))
    out.extend(
        f"trailer\n<< /Size {len(objects) + 1} /Root 1 0 R >>\nstartxref\n{xref_start}\n%%EOF\n".encode(
            "latin-1"
        )
    )
    return bytes(out)


class AgeGateTests(unittest.TestCase):
    def test_korean_full_age_boundaries(self) -> None:
        ref = date(2026, 12, 6)
        self.assertEqual(age_gate.calculate_age("2007-12-06", today=ref), 19)
        self.assertTrue(age_gate.is_adult_dob("2007-12-06", today=ref))

        self.assertEqual(age_gate.calculate_age("2007-12-07", today=ref), 18)
        self.assertFalse(age_gate.is_adult_dob("2007-12-07", today=ref))

        self.assertEqual(age_gate.calculate_age("2007-12-05", today=ref), 19)
        self.assertTrue(age_gate.is_adult_dob("2007-12-05", today=ref))

    def test_invalid_or_future_dob(self) -> None:
        ref = date(2026, 12, 6)
        with self.assertRaises(ValueError):
            age_gate.calculate_age("2026-12-07", today=ref)
        with self.assertRaises(ValueError):
            age_gate.calculate_age("2007/12/06", today=ref)
        with self.assertRaises(ValueError):
            age_gate.calculate_age("1880-01-01", today=ref)

    def test_assert_mode_allowed(self) -> None:
        minor = {"id": "p1", "dob": "2010-05-01", "is_adult": False}
        adult = {"id": "p2", "dob": "1995-03-10", "is_adult": True}

        self.assertEqual(age_gate.assert_mode_allowed(minor, "youth"), "youth")
        self.assertEqual(age_gate.assert_mode_allowed(adult, "adult"), "adult")
        with self.assertRaises(PermissionError):
            age_gate.assert_mode_allowed(minor, "adult")
        with self.assertRaises(PermissionError):
            age_gate.assert_mode_allowed(None, "adult")

    def test_pbkdf2_pin_hashing(self) -> None:
        hashed = age_gate.hash_pin("2580")
        self.assertTrue(hashed.startswith("pbkdf2_sha256$"))
        self.assertTrue(age_gate.verify_pin("2580", hashed))
        self.assertFalse(age_gate.verify_pin("0000", hashed))
        self.assertFalse(age_gate.verify_pin("2580", "invalid$hash"))


class DemoPackAndParserTests(unittest.TestCase):
    def test_demo_packs_structure(self) -> None:
        for pack in (demo_packs.DEMO_YOUTH_PACK, demo_packs.DEMO_ADULT_PACK):
            self.assertEqual(len(pack["concepts"]), 10)
            self.assertGreaterEqual(len(pack["questions"]), 24)
            types = {q["type"] for q in pack["questions"]}
            self.assertEqual(types, {"mcq", "ox", "cloze"})
            for q in pack["questions"]:
                self.assertIn(q["answer"], q["choices"])
                self.assertIn(q["difficulty"], (1, 2, 3))
                self.assertTrue(q["explanation"])
                self.assertTrue(isinstance(q.get("tags"), list) and len(q["tags"]) >= 1)

        youth_gyeongju = [q for q in demo_packs.DEMO_YOUTH_PACK["questions"] if "gyeongju" in q["tags"]]
        youth_amusement = [q for q in demo_packs.DEMO_YOUTH_PACK["questions"] if "amusement" in q["tags"]]
        self.assertGreaterEqual(len(youth_gyeongju), 8)
        self.assertGreaterEqual(len(youth_amusement), 8)

        adult_tags = {t for q in demo_packs.DEMO_ADULT_PACK["questions"] for t in q["tags"]}
        self.assertTrue({"law", "psychology", "business", "thriller"}.issubset(adult_tags))

    def test_offline_txt_parser(self) -> None:
        sample_path = PROJECT_ROOT / "tests" / "sample_study_note.txt"
        raw_bytes = sample_path.read_bytes()
        b64 = base64.b64encode(raw_bytes).decode("ascii")
        parsed = parser_engine.parse_study_payload(
            {
                "filename": "sample_study_note.txt",
                "mime_type": "text/plain",
                "content_b64": b64,
                "target_mode": "adult",
            }
        )
        self.assertEqual(parsed["parser_used"], "offline")
        self.assertGreaterEqual(len(parsed["concepts"]), 4)
        self.assertGreaterEqual(len(parsed["questions"]), 6)
        q_types = {q["type"] for q in parsed["questions"]}
        self.assertTrue({"mcq", "ox", "cloze"}.issubset(q_types))

    def test_offline_docx_parser(self) -> None:
        doc = Document()
        doc.add_paragraph("광합성: 식물이 빛 에너지를 이용해 이산화탄소와 물로부터 포도당을 합성하는 과정이다.")
        doc.add_paragraph("세포 호흡: 미토콘드리아에서 포도당을 분해하여 ATP 에너지를 생성하는 반응이다.")
        buf = io.BytesIO()
        doc.save(buf)
        b64 = base64.b64encode(buf.getvalue()).decode("ascii")
        parsed = parser_engine.parse_study_payload(
            {
                "filename": "bio.docx",
                "content_b64": b64,
                "subject": "생명과학",
                "target_mode": "youth",
            }
        )
        self.assertEqual(parsed["parser_used"], "offline")
        self.assertGreaterEqual(len(parsed["concepts"]), 2)
        self.assertGreaterEqual(len(parsed["questions"]), 2)

    def test_scanned_pdf_renders_images_and_falls_back_cleanly(self) -> None:
        pdf_bytes = _make_blank_pdf_bytes()
        text, imgs = parser_engine.extract_pdf(pdf_bytes)
        self.assertEqual(text, "")
        self.assertEqual(len(imgs), 1)
        self.assertEqual(imgs[0]["mime_type"], "image/jpeg")

        b64 = base64.b64encode(pdf_bytes).decode("ascii")
        with mock.patch(
            "backend.parser_engine.generate_pack_with_gemini",
            side_effect=RuntimeError("simulated network failure"),
        ):
            parsed = parser_engine.parse_study_payload(
                {
                    "filename": "scan.pdf",
                    "mime_type": "application/pdf",
                    "content_b64": b64,
                    "raw_text": "옥텟 규칙: 원자가 최외각 전자 8개를 채워 안정해지려는 경향이다.",
                    "target_mode": "youth",
                    "use_gemini": True,
                },
                gemini_api_key="AIzaFakeKeyForTest",
                use_gemini=True,
            )
        self.assertEqual(parsed["parser_used"], "offline_fallback")
        self.assertIn("simulated network failure", parsed["fallback_reason"])
        self.assertGreaterEqual(len(parsed["questions"]), 1)

    def test_gemini_success_path(self) -> None:
        fake_resp_body = json.dumps(
            {
                "candidates": [
                    {
                        "content": {
                            "parts": [
                                {
                                    "text": json.dumps(
                                        {
                                            "title": "AI 생성 팩",
                                            "subject": "경제학",
                                            "concepts": [
                                                {
                                                    "id": "g1",
                                                    "day": 1,
                                                    "title": "기회비용",
                                                    "subject": "경제학",
                                                    "summary": "선택으로 인해 포기한 대안 중 가장 큰 가치.",
                                                    "keywords": ["기회비용"],
                                                }
                                            ],
                                            "questions": [
                                                {
                                                    "id": "gq1",
                                                    "day": 1,
                                                    "type": "ox",
                                                    "prompt": "기회비용은 명시적 비용과 암묵적 비용의 합이다.",
                                                    "choices": ["O", "X"],
                                                    "answer": "O",
                                                    "explanation": "두 비용을 모두 포함합니다.",
                                                    "difficulty": 1,
                                                }
                                            ],
                                        },
                                        ensure_ascii=False,
                                    )
                                }
                            ]
                        }
                    }
                ]
            },
            ensure_ascii=False,
        ).encode("utf-8")

        fake_resp = mock.MagicMock()
        fake_resp.__enter__.return_value = fake_resp
        fake_resp.read.return_value = fake_resp_body

        with mock.patch("urllib.request.urlopen", return_value=fake_resp):
            parsed = parser_engine.parse_study_payload(
                {"raw_text": "기회비용 정리 노트", "target_mode": "adult", "use_gemini": True},
                gemini_api_key="AIzaFakeKey",
                use_gemini=True,
            )
        self.assertEqual(parsed["parser_used"], "gemini")
        self.assertEqual(parsed["title"], "AI 생성 팩")
        self.assertEqual(parsed["questions"][0]["answer"], "O")


class CutoutSpriteToolTests(unittest.TestCase):
    def test_green_chroma_cutout(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            src = Path(tmp) / "char.png"
            im = Image.new("RGB", (1024, 1280), (0, 255, 0))
            draw = ImageDraw.Draw(im)
            # Draw a humanoid silhouette (head + torso + legs) so transparent ratio is ~0.4-0.6
            draw.ellipse([412, 120, 612, 320], fill=(240, 200, 180))
            draw.rectangle([340, 320, 684, 780], fill=(40, 50, 95))
            draw.rectangle([370, 780, 480, 1279], fill=(30, 30, 50))
            draw.rectangle([544, 780, 654, 1279], fill=(30, 30, 50))
            im.save(src)

            stats = cutout_sprites.cutout_image(src)
            self.assertTrue(stats["ok"])
            self.assertTrue(stats["green_chroma"])
            self.assertGreaterEqual(stats["width"], 512)
            self.assertLessEqual(stats["height"], 1100)
            self.assertTrue(0.15 <= stats["transparent_ratio"] <= 0.85)
            with Image.open(src) as out:
                self.assertEqual(out.mode, "RGBA")
                self.assertEqual(out.getpixel((0, 0))[3], 0)

    def test_enclosed_green_pocket_removal(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            src = Path(tmp) / "pocket_char.png"
            im = Image.new("RGB", (800, 1000), (0, 255, 0))
            draw = ImageDraw.Draw(im)
            # Closed silhouette with an enclosed vivid green arm-waist gap inside
            draw.ellipse([300, 60, 500, 260], fill=(235, 195, 175))
            draw.rectangle([220, 260, 580, 999], fill=(40, 48, 92))
            # Enclosed green pocket (>= 12 px) surrounded completely by navy jacket/trousers
            draw.rectangle([270, 420, 320, 520], fill=(0, 255, 0))
            im.save(src)

            stats = cutout_sprites.cutout_image(src)
            self.assertTrue(stats["green_chroma"])
            self.assertGreaterEqual(stats["pockets_cleared"], 1)
            with Image.open(src) as out:
                self.assertEqual(out.mode, "RGBA")
                alpha = out.getchannel("A")
                w, h = out.size
                # Verify enclosed pocket inside torso region became transparent (original pocket 51x101 px)
                interior_transparent = sum(
                    1
                    for y in range(h // 3, (2 * h) // 3)
                    for x in range(w // 6, w // 2)
                    if alpha.getpixel((x, y)) == 0
                )
                self.assertGreaterEqual(interior_transparent, 4000)


class LiveServerIntegrationTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls._tmp_dir = tempfile.TemporaryDirectory()
        cls.db_path = Path(cls._tmp_dir.name) / "test_vn.db"
        cls._prev_quiet = vn_server.os.environ.get("STUDY_VN_QUIET")
        vn_server.os.environ["STUDY_VN_QUIET"] = "1"
        cls.srv = vn_server.create_server("127.0.0.1", port=0, db_path=cls.db_path)
        cls.base_url = f"http://127.0.0.1:{cls.srv.server_address[1]}"
        cls.thread = threading.Thread(target=cls.srv.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls) -> None:
        cls.srv.shutdown()
        cls.srv.server_close()
        cls.thread.join(timeout=3)
        if cls._prev_quiet is None:
            vn_server.os.environ.pop("STUDY_VN_QUIET", None)
        else:
            vn_server.os.environ["STUDY_VN_QUIET"] = cls._prev_quiet
        cls._tmp_dir.cleanup()

    def test_01_health_and_static_headers(self) -> None:
        status, data = _http_json(f"{self.base_url}/api/health")
        self.assertEqual(status, 200)
        self.assertEqual(data["status"], "ok")

        with urllib.request.urlopen(f"{self.base_url}/js/api.js", timeout=5) as resp:
            self.assertEqual(resp.status, 200)
            self.assertIn("charset=utf-8", resp.headers.get("Content-Type", "").lower())
            self.assertIn("no-cache", resp.headers.get("Cache-Control", "").lower())

    def test_02_profiles_pin_and_minor_403_isolation(self) -> None:
        # Create minor and adult profiles
        st, m_res = _http_json(
            f"{self.base_url}/api/profiles",
            method="POST",
            payload={
                "name": "민수",
                "gender": "male",
                "honorific": "선배",
                "dob": "2010-05-15",
            },
        )
        self.assertEqual(st, 201)
        minor_id = m_res["profile"]["id"]
        self.assertFalse(m_res["profile"]["is_adult"])
        self.assertNotIn("pin_hash", m_res["profile"])

        st, a_res = _http_json(
            f"{self.base_url}/api/profiles",
            method="POST",
            payload={
                "name": "서윤",
                "gender": "female",
                "honorific": "선생님",
                "dob": "1996-02-14",
                "pin": "9876",
            },
        )
        self.assertEqual(st, 201)
        adult_id = a_res["profile"]["id"]
        self.assertTrue(a_res["profile"]["is_adult"])
        self.assertTrue(a_res["profile"]["has_pin"])
        self.assertNotIn("pin_hash", a_res["profile"])

        # PIN verification
        st, pin_ok = _http_json(
            f"{self.base_url}/api/profiles/{adult_id}/verify-pin",
            method="POST",
            payload={"pin": "9876"},
        )
        self.assertEqual(st, 200)
        self.assertTrue(pin_ok["valid"])

        st, pin_bad = _http_json(
            f"{self.base_url}/api/profiles/{adult_id}/verify-pin",
            method="POST",
            payload={"pin": "1111"},
        )
        self.assertEqual(st, 200)
        self.assertFalse(pin_bad["valid"])

        # Minor 403 isolation across EVERY adult-mode endpoint
        minor_forbidden_calls = [
            ("GET", f"/api/packs?mode=adult&profile_id={minor_id}", None),
            ("GET", f"/api/packs?mode=adult", None),
            ("GET", f"/api/packs/demo_adult_pack?profile_id={minor_id}", None),
            (
                "POST",
                "/api/packs/upload",
                {"profile_id": minor_id, "raw_text": "테스트: 내용입니다.", "target_mode": "adult"},
            ),
            (
                "POST",
                "/api/packs/import",
                {
                    "profile_id": minor_id,
                    "pack": {"title": "불법", "target_mode": "adult", "concepts": [], "questions": []},
                },
            ),
            ("GET", f"/api/state?mode=adult&profile_id={minor_id}", None),
            ("POST", "/api/state", {"profile_id": minor_id, "mode": "adult", "pack_id": "demo_adult_pack"}),
            ("GET", f"/api/saves?mode=adult&profile_id={minor_id}", None),
            ("POST", "/api/saves", {"profile_id": minor_id, "mode": "adult", "slot_name": "x"}),
            ("GET", f"/api/srs?mode=adult&profile_id={minor_id}", None),
            ("POST", "/api/srs/record", {"profile_id": minor_id, "mode": "adult", "question_id": "a_q01"}),
            ("GET", f"/api/cg?mode=adult&profile_id={minor_id}", None),
            ("POST", "/api/cg/unlock", {"profile_id": minor_id, "mode": "adult", "cg_id": "adult_f1_cg"}),
        ]
        for method, path, body in minor_forbidden_calls:
            code, err = _http_json(f"{self.base_url}{path}", method=method, payload=body)
            self.assertEqual(code, 403, f"Expected 403 for {method} {path}, got {code}: {err}")

        # Adult mode allowed for adult_id
        st, packs_res = _http_json(f"{self.base_url}/api/packs?mode=adult&profile_id={adult_id}")
        self.assertEqual(st, 200)
        self.assertTrue(any(p["id"] == "demo_adult_pack" for p in packs_res["packs"]))

    def test_03_upload_import_state_saves_srs_cg_settings(self) -> None:
        st, a_res = _http_json(
            f"{self.base_url}/api/profiles",
            method="POST",
            payload={"name": "지훈", "gender": "male", "dob": "1994-08-20"},
        )
        self.assertEqual(st, 201)
        pid = a_res["profile"]["id"]

        # Upload sample TXT study note
        note_bytes = (PROJECT_ROOT / "tests" / "sample_study_note.txt").read_bytes()
        st, up_res = _http_json(
            f"{self.base_url}/api/packs/upload",
            method="POST",
            payload={
                "profile_id": pid,
                "filename": "sample_study_note.txt",
                "mime_type": "text/plain",
                "content_b64": base64.b64encode(note_bytes).decode("ascii"),
                "subject": "심리학·계약법",
                "target_mode": "adult",
                "use_gemini": False,
            },
        )
        self.assertEqual(st, 201)
        pack = up_res["pack"]
        self.assertEqual(up_res["parser_used"], "offline")
        self.assertGreaterEqual(len(pack["questions"]), 6)

        # JSON export -> import -> update -> delete
        st, imp_res = _http_json(
            f"{self.base_url}/api/packs/import",
            method="POST",
            payload={
                "profile_id": pid,
                "pack": {
                    "title": "가져온 노트",
                    "subject": pack["subject"],
                    "target_mode": "adult",
                    "concepts": pack["concepts"],
                    "questions": pack["questions"],
                },
            },
        )
        self.assertEqual(st, 201)
        imp_id = imp_res["pack"]["id"]

        st, upd_res = _http_json(
            f"{self.base_url}/api/packs/{imp_id}",
            method="PUT",
            payload={"profile_id": pid, "title": "수정된 노트"},
        )
        self.assertEqual(st, 200)
        self.assertEqual(upd_res["pack"]["title"], "수정된 노트")

        st, del_res = _http_json(
            f"{self.base_url}/api/packs/{imp_id}?profile_id={pid}",
            method="DELETE",
        )
        self.assertEqual(st, 200)
        self.assertTrue(del_res["deleted"])

        # State save & read
        st, st_res = _http_json(
            f"{self.base_url}/api/state",
            method="POST",
            payload={
                "profile_id": pid,
                "mode": "adult",
                "pack_id": pack["id"],
                "state": {"day": 3, "phase": "date", "affinities": {"adult_f1_serin": 35}},
            },
        )
        self.assertEqual(st, 200)
        self.assertEqual(st_res["state"]["day"], 3)

        st, st_get = _http_json(f"{self.base_url}/api/state?profile_id={pid}&mode=adult")
        self.assertEqual(st, 200)
        self.assertEqual(st_get["state"]["stats"]["affinities"]["adult_f1_serin"], 35)

        # Save slots
        st, sv_res = _http_json(
            f"{self.base_url}/api/saves",
            method="POST",
            payload={
                "profile_id": pid,
                "mode": "adult",
                "slot_name": "세린 루트 3일차",
                "pack_id": pack["id"],
                "day": 3,
                "phase": "date",
                "state": {"affinities": {"adult_f1_serin": 35}},
            },
        )
        self.assertEqual(st, 201)
        save_id = sv_res["save"]["id"]

        st, sv_list = _http_json(f"{self.base_url}/api/saves?profile_id={pid}&mode=adult")
        self.assertEqual(st, 200)
        self.assertEqual(len(sv_list["saves"]), 1)

        st, _ = _http_json(f"{self.base_url}/api/saves/{save_id}?profile_id={pid}", method="DELETE")
        self.assertEqual(st, 200)

        # SRS record & resolve
        sample_q = pack["questions"][0]
        st, srs_rec = _http_json(
            f"{self.base_url}/api/srs/record",
            method="POST",
            payload={
                "profile_id": pid,
                "mode": "adult",
                "pack_id": pack["id"],
                "question_id": sample_q["id"],
                "question": sample_q,
            },
        )
        self.assertEqual(st, 200)
        mistake_id = srs_rec["mistake"]["id"]

        st, srs_list = _http_json(f"{self.base_url}/api/srs?profile_id={pid}&mode=adult")
        self.assertEqual(st, 200)
        self.assertEqual(len(srs_list["mistakes"]), 1)

        st, srs_res = _http_json(
            f"{self.base_url}/api/srs/resolve",
            method="POST",
            payload={"profile_id": pid, "mode": "adult", "mistake_id": mistake_id},
        )
        self.assertEqual(st, 200)
        self.assertTrue(srs_res["mistake"]["resolved"])

        st, srs_list_after = _http_json(f"{self.base_url}/api/srs?profile_id={pid}&mode=adult")
        self.assertEqual(len(srs_list_after["mistakes"]), 0)

        # CG unlock
        st, cg_res = _http_json(
            f"{self.base_url}/api/cg/unlock",
            method="POST",
            payload={
                "profile_id": pid,
                "mode": "adult",
                "cg_id": "adult_f1_cg",
                "char_id": "adult_f1_serin",
            },
        )
        self.assertEqual(st, 200)
        self.assertEqual(cg_res["unlock"]["cg_id"], "adult_f1_cg")

        st, cg_list = _http_json(f"{self.base_url}/api/cg?profile_id={pid}&mode=adult")
        self.assertEqual(st, 200)
        self.assertEqual(len(cg_list["unlocks"]), 1)

        # Settings API key masking
        st, set_post = _http_json(
            f"{self.base_url}/api/settings",
            method="POST",
            payload={"gemini_api_key": "AIzaSySecretKey9876", "gemini_model": "gemini-2.5-flash", "use_gemini": True},
        )
        self.assertEqual(st, 200)
        self.assertEqual(set_post["settings"]["gemini_api_key"], "****9876")
        self.assertTrue(set_post["settings"]["has_gemini_key"])

        st, set_get = _http_json(f"{self.base_url}/api/settings")
        self.assertEqual(st, 200)
        self.assertEqual(set_get["settings"]["gemini_api_key"], "****9876")

    def test_04_real_text_pdf_upload_parsing(self) -> None:
        pdf_lines = [
            "Computer Science Study Note",
            "Stack: Last-In First-Out (LIFO) linear data structure used for call frames.",
            "Queue: First-In First-Out (FIFO) linear data structure used for BFS traversal.",
            "Binary Search: O(log N) search algorithm requiring a sorted array beforehand.",
            "1. Which data structure follows FIFO order for task scheduling?",
            "1) Queue",
            "2) Stack",
            "3) Binary Tree",
            "4) Graph",
            "Answer: 1",
            "Explanation: Queue removes elements in first-in first-out order.",
        ]
        pdf_bytes = _make_text_pdf_bytes(pdf_lines)
        b64 = base64.b64encode(pdf_bytes).decode("ascii")
        st, up_res = _http_json(
            f"{self.base_url}/api/packs/upload",
            method="POST",
            payload={
                "filename": "cs_notes.pdf",
                "mime_type": "application/pdf",
                "content_b64": b64,
                "subject": "Computer Science",
                "target_mode": "youth",
                "use_gemini": False,
            },
        )
        self.assertEqual(st, 201, up_res)
        self.assertEqual(up_res["parser_used"], "offline")
        pack = up_res["pack"]
        self.assertGreaterEqual(len(pack["concepts"]), 3)
        self.assertGreaterEqual(len(pack["questions"]), 3)

    def test_05_asset_upload_traversal_and_roundtrip(self) -> None:
        # Use isolated temp public_dir so tests never mutate real assets on disk
        with tempfile.TemporaryDirectory() as tmp_pub:
            pub_path = Path(tmp_pub)
            (pub_path / "assets" / "bg").mkdir(parents=True, exist_ok=True)
            (pub_path / "assets" / "sprites").mkdir(parents=True, exist_ok=True)
            tmp_db = pub_path / "asset_test.db"
            srv = vn_server.create_server("127.0.0.1", port=0, db_path=tmp_db, public_dir=pub_path)
            url = f"http://127.0.0.1:{srv.server_address[1]}"
            t = threading.Thread(target=srv.serve_forever, daemon=True)
            t.start()
            try:
                # Traversal & unknown rel_path must return 400
                bad_img_buf = io.BytesIO()
                Image.new("RGB", (64, 64), (10, 20, 30)).save(bad_img_buf, format="PNG")
                bad_b64 = base64.b64encode(bad_img_buf.getvalue()).decode("ascii")

                for bad_path in ("../server.py", "..\\..\\evil.png", "bg/nonexistent_asset.png", "hack/test.png"):
                    st, err = _http_json(
                        f"{url}/api/assets/upload",
                        method="POST",
                        payload={"rel_path": bad_path, "content_b64": bad_b64},
                    )
                    self.assertEqual(st, 400, f"Expected 400 for {bad_path}, got {st}: {err}")

                bg_rel = "bg/youth_cafe_study.png"
                sprite_rel = "sprites/youth_f1_seoyeon.png"
                bg_disk = pub_path / "assets" / bg_rel
                sprite_disk = pub_path / "assets" / sprite_rel

                # 1) Upload JPEG converted to PNG for BG
                bg_buf = io.BytesIO()
                Image.new("RGB", (640, 512), (200, 170, 140)).save(bg_buf, format="JPEG")
                bg_data_url = "data:image/jpeg;base64," + base64.b64encode(bg_buf.getvalue()).decode("ascii")
                st, res_bg = _http_json(
                    f"{url}/api/assets/upload",
                    method="POST",
                    payload={"rel_path": bg_rel, "content_b64": bg_data_url, "auto_cutout": False},
                )
                self.assertEqual(st, 200, res_bg)
                self.assertTrue(res_bg["ok"])
                self.assertEqual(res_bg["rel_path"], bg_rel)
                with Image.open(bg_disk) as im_bg:
                    self.assertEqual(im_bg.format, "PNG")
                    self.assertEqual(im_bg.size, (640, 512))

                # 2) Upload green-chroma sprite with auto_cutout=True
                sp_img = Image.new("RGB", (600, 900), (0, 255, 0))
                dr = ImageDraw.Draw(sp_img)
                dr.ellipse([220, 80, 380, 240], fill=(240, 200, 180))
                dr.rectangle([180, 240, 420, 620], fill=(50, 60, 110))
                dr.rectangle([200, 620, 280, 899], fill=(35, 35, 55))
                dr.rectangle([320, 620, 400, 899], fill=(35, 35, 55))
                sp_buf = io.BytesIO()
                sp_img.save(sp_buf, format="PNG")
                sp_b64 = base64.b64encode(sp_buf.getvalue()).decode("ascii")

                st, res_sp = _http_json(
                    f"{url}/api/assets/upload",
                    method="POST",
                    payload={"rel_path": sprite_rel, "content_b64": sp_b64, "auto_cutout": True},
                )
                self.assertEqual(st, 200, res_sp)
                self.assertTrue(res_sp["ok"])
                self.assertIsNotNone(res_sp["cutout"])
                self.assertTrue(res_sp["cutout"]["ok"])
                with Image.open(sprite_disk) as im_sp:
                    self.assertEqual(im_sp.mode, "RGBA")
                    self.assertEqual(im_sp.getpixel((0, 0))[3], 0)
            finally:
                srv.shutdown()
                srv.server_close()
                t.join(timeout=3)

    def test_06_comfyui_status_validation_and_mock_ok(self) -> None:
        for bad_url in ("", "file:///etc/passwd", "ftp://127.0.0.1:8188", "javascript:alert(1)"):
            q = urllib.parse.urlencode({"url": bad_url})
            st, err = _http_json(f"{self.base_url}/api/comfyui/status?{q}")
            self.assertEqual(st, 400, f"Expected 400 for {bad_url}, got {st}: {err}")

        # Test mocked successful ComfyUI responses
        real_urlopen = urllib.request.urlopen

        def fake_urlopen(req_or_url, timeout=5):
            u = req_or_url.full_url if hasattr(req_or_url, "full_url") else str(req_or_url)
            if u.startswith(self.base_url):
                return real_urlopen(req_or_url, timeout=timeout)
            resp = mock.MagicMock()
            resp.__enter__.return_value = resp
            if u.endswith("/system_stats"):
                resp.read.return_value = json.dumps(
                    {"devices": [{"name": "NVIDIA RTX 4090", "type": "cuda"}]}
                ).encode("utf-8")
            elif u.endswith("/object_info/CheckpointLoaderSimple"):
                resp.read.return_value = json.dumps(
                    {
                        "CheckpointLoaderSimple": {
                            "input": {"required": {"ckpt_name": [["animagineXL_v31.safetensors"]]}}
                        }
                    }
                ).encode("utf-8")
            else:
                raise AssertionError(f"Unexpected URL: {u}")
            return resp

        with mock.patch("urllib.request.urlopen", side_effect=fake_urlopen):
            q = urllib.parse.urlencode({"url": "http://127.0.0.1:8188"})
            st, data = _http_json(f"{self.base_url}/api/comfyui/status?{q}")
        self.assertEqual(st, 200, data)
        self.assertTrue(data["ok"])
        self.assertIn("NVIDIA RTX 4090", data["gpu"])
        self.assertEqual(data["checkpoints"], ["animagineXL_v31.safetensors"])

    def test_07_network_info_and_pwa_headers(self) -> None:
        st, net = _http_json(f"{self.base_url}/api/network-info")
        self.assertEqual(st, 200, net)
        self.assertEqual(net["port"], self.srv.server_address[1])
        self.assertEqual(net["local_url"], f"http://127.0.0.1:{self.srv.server_address[1]}")
        self.assertIsInstance(net["lan_urls"], list)

        # Spin up tiny temp-public server to verify /manifest.json & /sw.js headers deterministically
        with tempfile.TemporaryDirectory() as tmp_pub:
            pub_path = Path(tmp_pub)
            (pub_path / "manifest.json").write_text('{"name":"Test"}', encoding="utf-8")
            (pub_path / "sw.js").write_text("self.addEventListener('fetch',()=>{});", encoding="utf-8")
            tmp_db = pub_path / "tmp.db"
            pwa_srv = vn_server.create_server("127.0.0.1", port=0, db_path=tmp_db, public_dir=pub_path)
            pwa_url = f"http://127.0.0.1:{pwa_srv.server_address[1]}"
            t = threading.Thread(target=pwa_srv.serve_forever, daemon=True)
            t.start()
            try:
                with urllib.request.urlopen(f"{pwa_url}/manifest.json", timeout=5) as r1:
                    self.assertEqual(r1.status, 200)
                    self.assertIn("application/manifest+json", r1.headers.get("Content-Type", "").lower())
                with urllib.request.urlopen(f"{pwa_url}/sw.js", timeout=5) as r2:
                    self.assertEqual(r2.status, 200)
                    self.assertIn("application/javascript", r2.headers.get("Content-Type", "").lower())
                    self.assertEqual(r2.headers.get("Service-Worker-Allowed"), "/")
            finally:
                pwa_srv.shutdown()
                pwa_srv.server_close()
                t.join(timeout=3)

    def test_08_import_pack_respects_body_target_mode(self) -> None:
        st, adult_res = _http_json(
            f"{self.base_url}/api/profiles",
            method="POST",
            payload={
                "name": "ImportAdultTester",
                "gender": "male",
                "honorific": "선배",
                "dob": "1995-04-04",
            },
        )
        self.assertEqual(st, 201, adult_res)
        adult_id = adult_res["profile"]["id"]

        st, minor_res = _http_json(
            f"{self.base_url}/api/profiles",
            method="POST",
            payload={
                "name": "ImportMinorTester",
                "gender": "female",
                "honorific": "오빠",
                "dob": "2012-01-01",
            },
        )
        self.assertEqual(st, 201, minor_res)
        minor_id = minor_res["profile"]["id"]

        tpl_pack = json.loads(
            (PROJECT_ROOT / "public" / "templates" / "korean_history_joseon.json").read_text(encoding="utf-8")
        )
        self.assertEqual(tpl_pack["target_mode"], "youth")

        # Top-level target_mode="adult" must override template's default "youth" for adult profiles
        st, imported = _http_json(
            f"{self.base_url}/api/packs/import",
            method="POST",
            payload={"profile_id": adult_id, "target_mode": "adult", "pack": tpl_pack},
        )
        self.assertEqual(st, 201, imported)
        self.assertEqual(imported["pack"]["target_mode"], "adult")

        # Minors still receive 403 when trying to import with target_mode="adult"
        st_m, denied = _http_json(
            f"{self.base_url}/api/packs/import",
            method="POST",
            payload={"profile_id": minor_id, "target_mode": "adult", "pack": tpl_pack},
        )
        self.assertEqual(st_m, 403, denied)


class ReleasePackagerTests(unittest.TestCase):
    def test_package_release_excludes_db_and_cache(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp) / "study_romance_vn"
            (root / "data").mkdir(parents=True)
            (root / "__pycache__").mkdir(parents=True)
            (root / ".pytest_cache").mkdir(parents=True)
            (root / "server.py").write_text("print('ok')\n", encoding="utf-8")
            (root / "data" / "study_romance.db").write_bytes(b"sqlite")
            (root / "data" / "study_romance.db-wal").write_bytes(b"wal")
            (root / "__pycache__" / "server.cpython-315.pyc").write_bytes(b"pyc")
            (root / ".pytest_cache" / "README.md").write_text("cache", encoding="utf-8")
            (root / "app.log").write_text("log", encoding="utf-8")
            (root / "nul").write_text("nul", encoding="utf-8")

            out_zip = Path(tmp) / "study_romance_vn_release.zip"
            summary = package_release.build_release_zip(root, out_zip)
            self.assertEqual(summary["file_count"], 1)
            with zipfile.ZipFile(out_zip, "r") as zf:
                names = zf.namelist()
            self.assertEqual(names, ["study_romance_vn/server.py"])


class ComfyUiGeneratorTests(unittest.TestCase):
    def test_dry_run_prompts_resolutions_and_graph(self) -> None:
        proc = subprocess.run(
            [
                sys.executable,
                str(PROJECT_ROOT / "tools" / "generate_comfyui.py"),
                "--mode",
                "all",
                "--dry-run",
            ],
            capture_output=True,
            text=True,
            encoding="utf-8",
            check=False,
        )
        self.assertEqual(proc.returncode, 0, proc.stderr)
        data = json.loads(proc.stdout)
        self.assertTrue(data["dry_run"])
        self.assertEqual(data["checkpoint"], "auto-detect-checkpoint")
        self.assertEqual(data["count"], 62)

        expected_classes = {
            "1": "CheckpointLoaderSimple",
            "2": "CLIPTextEncode",
            "3": "CLIPTextEncode",
            "4": "EmptyLatentImage",
            "5": "KSampler",
            "6": "VAEDecode",
            "7": "SaveImage",
        }
        sprite_count = 0
        landscape_count = 0
        for item in data["items"]:
            wf = item["workflow"]
            for nid, ctype in expected_classes.items():
                self.assertIn(nid, wf)
                self.assertEqual(wf[nid]["class_type"], ctype)
            latent_inputs = wf["4"]["inputs"]
            if item["kind"] == "sprite":
                sprite_count += 1
                self.assertEqual((latent_inputs["width"], latent_inputs["height"]), (832, 1216))
            else:
                landscape_count += 1
                self.assertEqual((latent_inputs["width"], latent_inputs["height"]), (1344, 768))

        self.assertEqual(sprite_count, 24)
        self.assertEqual(landscape_count, 38)


class KoreanHistoryTemplateTests(unittest.TestCase):
    def test_builtin_korean_history_packs_cover_all_7_days(self) -> None:
        self.assertEqual(len(demo_packs.BUILTIN_PACKS), 18)
        for pack_id, mode in (
            ("korean_history_youth_pack", "youth"),
            ("korean_history_adult_pack", "adult"),
        ):
            pack = demo_packs.get_builtin_pack(pack_id)
            self.assertIsNotNone(pack)
            self.assertEqual(pack["target_mode"], mode)
            self.assertGreaterEqual(len(pack["concepts"]), 56)
            self.assertGreaterEqual(len(pack["questions"]), 140)
            self.assertEqual(pack.get("total_days"), 14)
            self.assertEqual({c["day"] for c in pack["concepts"]}, set(range(1, 15)))
            self.assertEqual({q["day"] for q in pack["questions"]}, set(range(1, 15)))
            concept_ids = {c["id"] for c in pack["concepts"]}
            for q in pack["questions"]:
                self.assertIn(q["concept_id"], concept_ids)
                self.assertIn(q["answer"], q["choices"])

    def test_korean_history_static_templates_valid_and_synced(self) -> None:
        expected = {
            "korean_history_full_7days.json": (56, 140),
            "korean_history_ancient_goryeo.json": (8, 20),
            "korean_history_joseon.json": (8, 20),
            "korean_history_modern.json": (8, 20),
            "korean_history_blank_template.json": (7, 7),
        }
        for fname, (c_count, q_count) in expected.items():
            pub_file = PROJECT_ROOT / "public" / "templates" / fname
            root_file = PROJECT_ROOT / "templates" / fname
            self.assertTrue(pub_file.is_file(), f"Missing {pub_file}")
            self.assertTrue(root_file.is_file(), f"Missing {root_file}")
            pub_data = json.loads(pub_file.read_text(encoding="utf-8"))
            root_data = json.loads(root_file.read_text(encoding="utf-8"))
            self.assertEqual(pub_data, root_data)
            self.assertEqual(len(pub_data["concepts"]), c_count)
            self.assertEqual(len(pub_data["questions"]), q_count)
            concept_ids = {c["id"] for c in pub_data["concepts"]}
            for q in pub_data["questions"]:
                self.assertIn(q["concept_id"], concept_ids)
                self.assertIn(q["answer"], q["choices"])


class JapaneseN5TemplateTests(unittest.TestCase):
    def test_builtin_japanese_n5_packs_cover_all_7_days(self) -> None:
        self.assertEqual(len(demo_packs.BUILTIN_PACKS), 18)
        for pack_id, mode in (
            ("japanese_n5_youth_pack", "youth"),
            ("japanese_n5_adult_pack", "adult"),
        ):
            pack = demo_packs.get_builtin_pack(pack_id)
            self.assertIsNotNone(pack)
            self.assertEqual(pack["target_mode"], mode)
            self.assertGreaterEqual(len(pack["concepts"]), 56)
            self.assertGreaterEqual(len(pack["questions"]), 140)
            self.assertEqual(pack.get("total_days"), 14)
            self.assertEqual({c["day"] for c in pack["concepts"]}, set(range(1, 15)))
            self.assertEqual({q["day"] for q in pack["questions"]}, set(range(1, 15)))
            concept_ids = {c["id"] for c in pack["concepts"]}
            for q in pack["questions"]:
                self.assertIn(q["concept_id"], concept_ids)
                self.assertIn(q["answer"], q["choices"])

    def test_japanese_n5_static_templates_valid_and_synced(self) -> None:
        expected = {
            "japanese_n5_full_7days.json": (56, 140),
            "japanese_kana_basics.json": (8, 20),
            "japanese_jlpt_n5_drill.json": (8, 20),
        }
        for fname, (c_count, q_count) in expected.items():
            pub_file = PROJECT_ROOT / "public" / "templates" / fname
            root_file = PROJECT_ROOT / "templates" / fname
            self.assertTrue(pub_file.is_file(), f"Missing {pub_file}")
            self.assertTrue(root_file.is_file(), f"Missing {root_file}")
            pub_data = json.loads(pub_file.read_text(encoding="utf-8"))
            root_data = json.loads(root_file.read_text(encoding="utf-8"))
            self.assertEqual(pub_data, root_data)
            self.assertEqual(len(pub_data["concepts"]), c_count)
            self.assertEqual(len(pub_data["questions"]), q_count)
            concept_ids = {c["id"] for c in pub_data["concepts"]}
            for q in pub_data["questions"]:
                self.assertIn(q["concept_id"], concept_ids)
                self.assertIn(q["answer"], q["choices"])


class JapaneseN4TemplateTests(unittest.TestCase):
    def test_builtin_japanese_n4_packs_cover_all_7_days(self) -> None:
        self.assertEqual(len(demo_packs.BUILTIN_PACKS), 18)
        for pack_id, mode in (
            ("japanese_n4_youth_pack", "youth"),
            ("japanese_n4_adult_pack", "adult"),
        ):
            pack = demo_packs.get_builtin_pack(pack_id)
            self.assertIsNotNone(pack)
            self.assertEqual(pack["target_mode"], mode)
            self.assertGreaterEqual(len(pack["concepts"]), 56)
            self.assertGreaterEqual(len(pack["questions"]), 140)
            self.assertEqual(pack.get("total_days"), 14)
            self.assertEqual({c["day"] for c in pack["concepts"]}, set(range(1, 15)))
            self.assertEqual({q["day"] for q in pack["questions"]}, set(range(1, 15)))
            concept_ids = {c["id"] for c in pack["concepts"]}
            for q in pack["questions"]:
                self.assertIn(q["concept_id"], concept_ids)
                self.assertIn(q["answer"], q["choices"])

    def test_japanese_n4_static_templates_valid_and_synced(self) -> None:
        expected = {
            "japanese_n4_full_7days.json": (56, 140),
            "japanese_jlpt_n4_grammar_keigo.json": (8, 20),
        }
        for fname, (c_count, q_count) in expected.items():
            pub_file = PROJECT_ROOT / "public" / "templates" / fname
            root_file = PROJECT_ROOT / "templates" / fname
            self.assertTrue(pub_file.is_file(), f"Missing {pub_file}")
            self.assertTrue(root_file.is_file(), f"Missing {root_file}")
            pub_data = json.loads(pub_file.read_text(encoding="utf-8"))
            root_data = json.loads(root_file.read_text(encoding="utf-8"))
            self.assertEqual(pub_data, root_data)
            self.assertEqual(len(pub_data["concepts"]), c_count)
            self.assertEqual(len(pub_data["questions"]), q_count)
            concept_ids = {c["id"] for c in pub_data["concepts"]}
            for q in pub_data["questions"]:
                self.assertIn(q["concept_id"], concept_ids)
                self.assertIn(q["answer"], q["choices"])


class CurriculumExpansionAndSyncTests(unittest.TestCase):
    EXPECTED_IDS = [
        "demo_youth_pack",
        "demo_adult_pack",
        "korean_history_youth_pack",
        "korean_history_adult_pack",
        "japanese_n5_youth_pack",
        "japanese_n5_adult_pack",
        "japanese_n4_youth_pack",
        "japanese_n4_adult_pack",
        "japanese_n3_youth_pack",
        "japanese_n3_adult_pack",
        "english_toeic_youth_pack",
        "english_toeic_adult_pack",
        "cs_ai_youth_pack",
        "cs_ai_adult_pack",
        "economics_finance_youth_pack",
        "economics_finance_adult_pack",
        "japanese_travel_youth_pack",
        "japanese_travel_adult_pack",
    ]

    FOURTEEN_DAY_FULL_IDS = [
        "korean_history_youth_pack",
        "korean_history_adult_pack",
        "japanese_n5_youth_pack",
        "japanese_n5_adult_pack",
        "japanese_n4_youth_pack",
        "japanese_n4_adult_pack",
        "japanese_n3_youth_pack",
        "japanese_n3_adult_pack",
        "english_toeic_youth_pack",
        "english_toeic_adult_pack",
        "cs_ai_youth_pack",
        "cs_ai_adult_pack",
        "economics_finance_youth_pack",
        "economics_finance_adult_pack",
        "japanese_travel_youth_pack",
        "japanese_travel_adult_pack",
    ]

    def test_all_18_builtin_packs_and_structured_concept_fields(self) -> None:
        actual_ids = [p["id"] for p in demo_packs.BUILTIN_PACKS]
        self.assertEqual(actual_ids, self.EXPECTED_IDS)
        self.assertEqual(len(actual_ids), 18)

        for pack in demo_packs.BUILTIN_PACKS:
            cids = [c["id"] for c in pack["concepts"]]
            self.assertEqual(len(cids), len(set(cids)), f"Duplicate concept id in {pack['id']}")
            qids = [q["id"] for q in pack["questions"]]
            self.assertEqual(len(qids), len(set(qids)), f"Duplicate question id in {pack['id']}")

            for c in pack["concepts"]:
                self.assertTrue(c.get("summary"), f"{pack['id']} {c['id']} missing summary")
                self.assertTrue(c.get("tldr"), f"{pack['id']} {c['id']} missing tldr")
                self.assertIsInstance(c.get("bullets"), list)
                self.assertGreaterEqual(len(c["bullets"]), 3, f"{pack['id']} {c['id']} bullets")
                self.assertIsInstance(c.get("examples"), list)
                self.assertGreaterEqual(len(c["examples"]), 2, f"{pack['id']} {c['id']} examples")
                for ex in c["examples"]:
                    self.assertTrue(ex.get("expr") and ex.get("meaning"))
                    if pack["id"].startswith("japanese_travel"):
                        has_jp = any(
                            ("\u3040" <= ch <= "\u30ff") or ("\u4e00" <= ch <= "\u9fff")
                            for ch in ex["expr"]
                        )
                        self.assertTrue(has_jp, f"{pack['id']} {c['id']} missing Japanese in expr: {ex['expr']}")
                self.assertTrue(c.get("mnemonic"), f"{pack['id']} {c['id']} missing mnemonic")
                self.assertTrue(c.get("pitfall"), f"{pack['id']} {c['id']} missing pitfall")
                self.assertIsInstance(c.get("deep_notes"), list)
                self.assertGreaterEqual(len(c["deep_notes"]), 2, f"{pack['id']} {c['id']} deep_notes")
                self.assertIsInstance(c.get("comparison"), list)
                self.assertGreaterEqual(len(c["comparison"]), 2, f"{pack['id']} {c['id']} comparison")
                qc = c.get("quick_check") or {}
                self.assertTrue(qc.get("q") and qc.get("a") and qc.get("wrong"), f"{pack['id']} {c['id']} quick_check")
                qc2 = c.get("quick_check_2") or {}
                self.assertTrue(qc2.get("q") and qc2.get("a") and qc2.get("wrong"), f"{pack['id']} {c['id']} quick_check_2")

            cid_set = set(cids)
            for q in pack["questions"]:
                self.assertIn(q["concept_id"], cid_set)
                self.assertIn(q["type"], ("mcq", "ox", "cloze"))
                self.assertIn(q["answer"], q["choices"])
                self.assertIn(q["difficulty"], (1, 2, 3))
                self.assertTrue(q.get("explanation"))
                self.assertTrue(isinstance(q.get("tags"), list) and len(q["tags"]) >= 1)

            if pack["id"].startswith("japanese_"):
                blob = json.dumps(pack, ensure_ascii=False)
                for forbidden in ("계약법", "계약서", "민법", "로펌", "재무제표"):
                    self.assertNotIn(forbidden, blob, f"Forbidden term {forbidden} in {pack['id']}")

    def test_16_full_14day_packs_volume_and_day_distribution(self) -> None:
        self.assertEqual(len(self.FOURTEEN_DAY_FULL_IDS), 16)
        for pack_id in self.FOURTEEN_DAY_FULL_IDS:
            pack = demo_packs.get_builtin_pack(pack_id)
            self.assertIsNotNone(pack)
            self.assertEqual(pack.get("total_days"), 14, pack_id)
            self.assertEqual(len(pack["concepts"]), 56, pack_id)
            self.assertEqual(len(pack["questions"]), 140, pack_id)
            self.assertEqual({c["day"] for c in pack["concepts"]}, set(range(1, 15)), pack_id)
            self.assertEqual({q["day"] for q in pack["questions"]}, set(range(1, 15)), pack_id)
            self.assertEqual({q["type"] for q in pack["questions"]}, {"mcq", "ox", "cloze"}, pack_id)

    def test_normalize_pack_payload_preserves_structured_concept_fields(self) -> None:
        raw_pack = {
            "title": "구조화 테스트 팩",
            "subject": "경제 · 금융",
            "concepts": [
                {
                    "id": "sc1",
                    "day": 14,
                    "title": "실질금리",
                    "subject": "경제",
                    "summary": "명목금리에서 물가상승률을 뺀 금리.",
                    "keywords": ["실질금리", "피셔방정식"],
                    "tldr": "실질금리 ≈ 명목금리 - 물가상승률",
                    "bullets": ["명목금리 기준", "기대인플레이션 차감", "구매력 판단"],
                    "examples": [{"expr": "명목 4% - 물가 5% = -1%", "meaning": "마이너스 실질금리"}],
                    "deep_notes": ["명목금리에서 기대인플레이션을 차감한 지표.", "자산 실질 구매력 판별 기준."],
                    "comparison": [{"left": "명목금리", "right": "실질금리", "note": "물가 차감 여부"}],
                    "mnemonic": "실질은 명목 빼기 물가",
                    "pitfall": "명목금리 상승이 항상 실질금리 상승은 아님",
                    "quick_check": {"q": "명목 3%, 물가 4%일 때 실질금리는?", "a": "-1%", "wrong": "+7%"},
                    "quick_check_2": {"q": "실질금리가 마이너스일 때 유리한 선택은?", "a": "실물·인플레 헤지 검토", "wrong": "무조건 현금 보유"},
                    "key_point": "구매력 기준 이자율",
                    "example": "예금 3% vs 물가 4%",
                    "tags": ["macro", "rate"],
                }
            ],
            "questions": [
                {
                    "id": "sq1",
                    "day": 14,
                    "type": "ox",
                    "prompt": "실질금리는 물가를 반영한다.",
                    "choices": ["O", "X"],
                    "answer": "O",
                    "explanation": "피셔 방정식 기준.",
                    "difficulty": 1,
                    "concept_id": "sc1",
                    "tags": ["macro"],
                }
            ],
        }
        norm = parser_engine._normalize_pack_payload(raw_pack, "기본 제목", "기본 과목")
        self.assertEqual(norm["total_days"], 14)
        self.assertEqual(len(norm["concepts"]), 1)
        c = norm["concepts"][0]
        self.assertEqual(c["day"], 14)
        self.assertEqual(c["tldr"], "실질금리 ≈ 명목금리 - 물가상승률")
        self.assertEqual(c["bullets"], ["명목금리 기준", "기대인플레이션 차감", "구매력 판단"])
        self.assertEqual(c["examples"], [{"expr": "명목 4% - 물가 5% = -1%", "meaning": "마이너스 실질금리"}])
        self.assertEqual(c["deep_notes"], ["명목금리에서 기대인플레이션을 차감한 지표.", "자산 실질 구매력 판별 기준."])
        self.assertEqual(c["comparison"], [{"left": "명목금리", "right": "실질금리", "note": "물가 차감 여부"}])
        self.assertEqual(c["mnemonic"], "실질은 명목 빼기 물가")
        self.assertEqual(c["pitfall"], "명목금리 상승이 항상 실질금리 상승은 아님")
        self.assertEqual(c["quick_check"], {"q": "명목 3%, 물가 4%일 때 실질금리는?", "a": "-1%", "wrong": "+7%"})
        self.assertEqual(c["quick_check_2"], {"q": "실질금리가 마이너스일 때 유리한 선택은?", "a": "실물·인플레 헤지 검토", "wrong": "무조건 현금 보유"})
        self.assertEqual(c["key_point"], "구매력 기준 이자율")
        self.assertEqual(c["example"], "예금 3% vs 물가 4%")
        self.assertEqual(c["tags"], ["macro", "rate"])

    def test_new_full_14day_templates_synced_and_worker_js_compact(self) -> None:
        import gzip

        for fname, meta in demo_packs.STATIC_TEMPLATE_DEFINITIONS.items():
            pub_file = PROJECT_ROOT / "public" / "templates" / fname
            root_file = PROJECT_ROOT / "templates" / fname
            self.assertTrue(pub_file.is_file(), f"Missing {pub_file}")
            self.assertTrue(root_file.is_file(), f"Missing {root_file}")
            pub_data = json.loads(pub_file.read_text(encoding="utf-8"))
            root_data = json.loads(root_file.read_text(encoding="utf-8"))
            self.assertEqual(pub_data, root_data)
            src = demo_packs.get_builtin_pack(meta["source_pack_id"])
            self.assertEqual(pub_data["concepts"], src["concepts"])
            self.assertEqual(pub_data["questions"], src["questions"])
            self.assertEqual(pub_data.get("total_days"), 14)
            self.assertEqual(len(pub_data["concepts"]), 56)
            self.assertEqual(len(pub_data["questions"]), 140)

        builtin_json = PROJECT_ROOT / "public" / "data" / "builtin_packs.json"
        self.assertTrue(builtin_json.is_file())
        builtin_raw = builtin_json.read_bytes()
        self.assertLess(len(builtin_raw), 4_000_000)
        builtin_payload = json.loads(builtin_raw.decode("utf-8"))
        self.assertEqual(builtin_payload.get("version"), "v13")
        self.assertEqual(len(builtin_payload.get("base", [])), 10)
        self.assertEqual(len(builtin_payload.get("derive", [])), 8)

        worker_js = PROJECT_ROOT / "cloudflare_worker" / "src" / "demo_packs.js"
        self.assertTrue(worker_js.is_file())
        raw = worker_js.read_bytes()
        gz = gzip.compress(raw, compresslevel=9)
        self.assertLess(len(raw), 4_000_000)
        self.assertLess(len(gz), 1_000_000)
        text = raw.decode("utf-8")
        for pid in self.EXPECTED_IDS:
            self.assertIn(pid, text)

        worker_entry = PROJECT_ROOT / "cloudflare_worker" / "src" / "worker.js"
        worker_entry_text = worker_entry.read_text(encoding="utf-8")
        self.assertNotIn("from './demo_packs.js'", worker_entry_text)
        self.assertIn("BUILTIN_PACKS_VERSION = 'v13'", worker_entry_text)


if __name__ == "__main__":
    unittest.main(verbosity=2)
