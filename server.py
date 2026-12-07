#!/usr/bin/env python3
"""HTTP server for Study Romance VN (Python stdlib ThreadingHTTPServer)."""

from __future__ import annotations

import base64
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import io
import json
import mimetypes
import os
from pathlib import Path
import socket
import sys
import urllib.error
from urllib.parse import parse_qs, unquote, urlparse
import urllib.request

from PIL import Image

from backend import age_gate, db, parser_engine
from tools import cutout_sprites, verify_assets


PROJECT_ROOT = Path(__file__).resolve().parent
PUBLIC_DIR = PROJECT_ROOT / "public"
ALLOWED_ASSET_PATHS = set(verify_assets.ALL_ASSETS)

mimetypes.init()
mimetypes.add_type("application/javascript", ".js")
mimetypes.add_type("application/javascript", ".mjs")
mimetypes.add_type("text/css", ".css")
mimetypes.add_type("application/json", ".json")
mimetypes.add_type("image/svg+xml", ".svg")


def _content_type_for(path: Path) -> str:
    ext = path.suffix.lower()
    if path.name == "manifest.json" or ext == ".webmanifest":
        return "application/manifest+json; charset=utf-8"
    if ext in (".js", ".mjs"):
        return "application/javascript; charset=utf-8"
    if ext == ".css":
        return "text/css; charset=utf-8"
    if ext in (".html", ".htm"):
        return "text/html; charset=utf-8"
    if ext == ".json":
        return "application/json; charset=utf-8"
    if ext == ".svg":
        return "image/svg+xml; charset=utf-8"
    if ext == ".txt":
        return "text/plain; charset=utf-8"
    guessed, _ = mimetypes.guess_type(str(path))
    return guessed or "application/octet-stream"


def discover_lan_ipv4s() -> list[str]:
    """Discover non-loopback LAN IPv4 addresses without crashing offline."""
    ips: list[str] = []

    def add_ip(candidate: str) -> None:
        cleaned = (candidate or "").strip()
        if not cleaned or cleaned.startswith("127.") or cleaned == "0.0.0.0":
            return
        if ":" in cleaned:
            return
        if cleaned not in ips:
            ips.append(cleaned)

    try:
        sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        sock.settimeout(0.5)
        try:
            sock.connect(("8.8.8.8", 80))
            add_ip(sock.getsockname()[0])
        finally:
            sock.close()
    except OSError:
        pass

    try:
        _, _, addr_list = socket.gethostbyname_ex(socket.gethostname())
        for addr in addr_list:
            add_ip(addr)
    except OSError:
        pass

    return ips


class StudyRomanceHandler(BaseHTTPRequestHandler):
    server_version = "StudyRomanceVN/1.0"

    def log_message(self, format: str, *args) -> None:
        if os.environ.get("STUDY_VN_QUIET") == "1":
            return
        super().log_message(format, *args)

    @property
    def db_path(self) -> Path:
        return self.server.db_path

    @property
    def public_dir(self) -> Path:
        return self.server.public_dir

    def _send_json(self, status: int, payload: dict) -> None:
        raw = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate")
        self.end_headers()
        self.wfile.write(raw)

    def _send_error_json(self, status: int, message: str) -> None:
        self._send_json(status, {"error": message, "status": status})

    def _read_json_body(self) -> dict:
        length_str = self.headers.get("Content-Length", "0")
        try:
            length = int(length_str)
        except ValueError as exc:
            raise ValueError("Invalid Content-Length") from exc
        if length <= 0:
            return {}
        if length > 32 * 1024 * 1024:
            raise ValueError("요청 본문이 너무 큽니다 (최대 32MB).")
        raw = self.rfile.read(length)
        try:
            data = json.loads(raw.decode("utf-8"))
        except Exception as exc:
            raise ValueError(f"JSON 파싱 실패: {exc}") from exc
        if not isinstance(data, dict):
            raise ValueError("JSON 본문은 객체여야 합니다.")
        return data

    def _resolve_profile_and_mode(
        self,
        profile_id: str | None,
        requested_mode: str | None,
    ) -> tuple[dict | None, str]:
        profile = None
        if profile_id:
            profile = db.get_profile(profile_id, db_path=self.db_path)
            if profile is None:
                raise LookupError("프로필을 찾을 수 없습니다.")
        mode = age_gate.assert_mode_allowed(profile, requested_mode or "youth")
        return profile, mode

    def _require_profile_and_mode(
        self,
        profile_id: str | None,
        requested_mode: str | None,
    ) -> tuple[dict, str]:
        if not profile_id:
            raise ValueError("profile_id가 필요합니다.")
        profile = db.get_profile(profile_id, db_path=self.db_path)
        if profile is None:
            raise LookupError("프로필을 찾을 수 없습니다.")
        mode = age_gate.assert_mode_allowed(profile, requested_mode or "youth")
        return profile, mode

    def _serve_static(self, req_path: str) -> None:
        rel = unquote(req_path.lstrip("/"))
        if not rel:
            rel = "index.html"
        pub_root = self.public_dir.resolve()
        candidate = (pub_root / rel).resolve()
        if candidate != pub_root and pub_root not in candidate.parents:
            self._send_error_json(HTTPStatus.FORBIDDEN, "접근이 허용되지 않은 경로입니다.")
            return
        if candidate.is_dir():
            candidate = candidate / "index.html"
        if not candidate.is_file():
            self._send_error_json(HTTPStatus.NOT_FOUND, "파일을 찾을 수 없습니다.")
            return

        data = candidate.read_bytes()
        ctype = _content_type_for(candidate)
        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(data)))
        if candidate.name == "sw.js":
            self.send_header("Service-Worker-Allowed", "/")
        if candidate.suffix.lower() in (".js", ".mjs", ".css", ".html") or candidate.name == "manifest.json":
            self.send_header("Cache-Control", "no-store, no-cache, must-revalidate")
        self.end_headers()
        self.wfile.write(data)

    def _handle_asset_upload(self, body: dict) -> dict:
        raw_rel = str(body.get("rel_path") or "").strip().replace("\\", "/")
        if not raw_rel or ".." in raw_rel.split("/"):
            raise ValueError("유효하지 않은 에셋 경로입니다.")
        rel = raw_rel.lstrip("/")
        if rel not in ALLOWED_ASSET_PATHS:
            raise ValueError(f"허용된 62개 에셋 경로가 아닙니다: {rel}")

        is_adult_asset = (
            rel == "ui/title_adult.png"
            or rel == "bg/event_penthouse_storm.png"
            or "/adult_" in rel
        )
        if body.get("profile_id") and is_adult_asset:
            self._resolve_profile_and_mode(body.get("profile_id"), "adult")

        content_b64 = str(body.get("content_b64") or "").strip()
        if not content_b64:
            raise ValueError("이미지 content_b64 데이터가 필요합니다.")
        if content_b64.startswith("data:") and ";base64," in content_b64:
            content_b64 = content_b64.split(";base64,", 1)[1]
        try:
            raw_bytes = base64.b64decode(content_b64, validate=False)
        except Exception as exc:
            raise ValueError(f"Base64 이미지 디코딩 실패: {exc}") from exc

        try:
            with Image.open(io.BytesIO(raw_bytes)) as im:
                im.load()
                if rel.startswith("sprites/"):
                    out_im = im.convert("RGBA")
                elif im.mode in ("RGB", "RGBA"):
                    out_im = im.copy()
                else:
                    out_im = im.convert("RGB")
        except Exception as exc:
            raise ValueError(f"유효한 이미지 파일(PNG/JPG/WebP)이 아닙니다: {exc}") from exc

        dest_path = (self.public_dir / "assets" / rel).resolve()
        assets_root = (self.public_dir / "assets").resolve()
        if assets_root not in dest_path.parents:
            raise ValueError("허용되지 않은 에셋 저장 경로입니다.")
        dest_path.parent.mkdir(parents=True, exist_ok=True)
        out_im.save(dest_path, format="PNG")

        cutout_stats = None
        if rel.startswith("sprites/") and bool(body.get("auto_cutout")):
            cutout_stats = cutout_sprites.cutout_image(dest_path, dest_path)

        return {
            "ok": True,
            "rel_path": rel,
            "path": f"assets/{rel}",
            "cutout": cutout_stats,
        }

    def _check_comfyui_status(self, raw_url: str) -> dict:
        cleaned = (raw_url or "").strip()
        parsed = urlparse(cleaned)
        if parsed.scheme not in ("http", "https") or not parsed.netloc:
            raise ValueError("ComfyUI URL은 http:// 또는 https:// 형식이어야 합니다.")

        base = cleaned.rstrip("/")
        try:
            with urllib.request.urlopen(f"{base}/system_stats", timeout=5) as resp:
                stats_json = json.loads(resp.read().decode("utf-8"))
            devices = stats_json.get("devices") or []
            gpu_names = [
                str(d.get("name") or d.get("type") or "GPU")
                for d in devices
                if isinstance(d, dict)
            ]
            gpu_summary = ", ".join(gpu_names) if gpu_names else "Connected"

            checkpoints: list[str] = []
            try:
                with urllib.request.urlopen(
                    f"{base}/object_info/CheckpointLoaderSimple", timeout=5
                ) as ckpt_resp:
                    ckpt_json = json.loads(ckpt_resp.read().decode("utf-8"))
                ckpt_list = (
                    ckpt_json.get("CheckpointLoaderSimple", {})
                    .get("input", {})
                    .get("required", {})
                    .get("ckpt_name", [[]])[0]
                )
                checkpoints = [str(c) for c in (ckpt_list or [])]
            except Exception:
                checkpoints = []

            return {
                "ok": True,
                "gpu": gpu_summary,
                "checkpoints": checkpoints,
                "error": None,
            }
        except Exception as exc:
            return {
                "ok": False,
                "gpu": None,
                "checkpoints": [],
                "error": str(exc),
            }

    def _dispatch_error(self, exc: Exception) -> None:
        if isinstance(exc, PermissionError):
            self._send_error_json(HTTPStatus.FORBIDDEN, str(exc))
        elif isinstance(exc, LookupError):
            self._send_error_json(HTTPStatus.NOT_FOUND, str(exc))
        elif isinstance(exc, ValueError):
            self._send_error_json(HTTPStatus.BAD_REQUEST, str(exc))
        else:
            self._send_error_json(HTTPStatus.INTERNAL_SERVER_ERROR, f"서버 오류: {exc}")

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path
        qs = {k: v[0] for k, v in parse_qs(parsed.query).items() if v}

        if not path.startswith("/api/"):
            self._serve_static(path)
            return

        try:
            if path == "/api/health":
                assets_ok, results = verify_assets.verify_all(self.public_dir / "assets")
                passed = sum(1 for r in results if r["ok"])
                self._send_json(
                    HTTPStatus.OK,
                    {
                        "status": "ok",
                        "python_version": sys.version.split()[0],
                        "assets_ready": assets_ok,
                        "assets_passed": passed,
                        "assets_total": len(results),
                    },
                )
                return

            if path == "/api/profiles":
                profiles = db.list_profiles(db_path=self.db_path)
                self._send_json(HTTPStatus.OK, {"profiles": profiles})
                return

            if path.startswith("/api/profiles/"):
                pid = unquote(path[len("/api/profiles/") :]).strip("/")
                if not pid or "/" in pid:
                    raise LookupError("잘못된 프로필 경로입니다.")
                profile = db.get_profile(pid, db_path=self.db_path)
                if profile is None:
                    raise LookupError("프로필을 찾을 수 없습니다.")
                self._send_json(HTTPStatus.OK, {"profile": profile})
                return

            if path == "/api/packs":
                mode = qs.get("mode")
                profile_id = qs.get("profile_id")
                if mode:
                    _, clean_mode = self._resolve_profile_and_mode(profile_id, mode)
                    packs = db.list_packs(mode=clean_mode, db_path=self.db_path)
                else:
                    # Without explicit mode, only expose adult packs if profile_id is verified adult
                    if profile_id:
                        profile = db.get_profile(profile_id, db_path=self.db_path)
                        if profile is None:
                            raise LookupError("프로필을 찾을 수 없습니다.")
                        if profile["is_adult"]:
                            packs = db.list_packs(db_path=self.db_path)
                        else:
                            packs = db.list_packs(mode="youth", db_path=self.db_path)
                    else:
                        packs = db.list_packs(mode="youth", db_path=self.db_path)
                self._send_json(HTTPStatus.OK, {"packs": packs})
                return

            if path.startswith("/api/packs/"):
                pack_id = unquote(path[len("/api/packs/") :]).strip("/")
                pack = db.get_pack(pack_id, db_path=self.db_path)
                if pack is None:
                    raise LookupError("스터디 팩을 찾을 수 없습니다.")
                self._resolve_profile_and_mode(qs.get("profile_id"), pack["target_mode"])
                self._send_json(HTTPStatus.OK, {"pack": pack})
                return

            if path == "/api/state":
                profile, mode = self._require_profile_and_mode(
                    qs.get("profile_id"), qs.get("mode")
                )
                state = db.get_game_state(profile["id"], mode, db_path=self.db_path)
                self._send_json(HTTPStatus.OK, {"state": state})
                return

            if path == "/api/saves":
                profile, mode = self._require_profile_and_mode(
                    qs.get("profile_id"), qs.get("mode")
                )
                saves = db.list_save_slots(profile["id"], mode, db_path=self.db_path)
                self._send_json(HTTPStatus.OK, {"saves": saves})
                return

            if path == "/api/srs":
                profile, mode = self._require_profile_and_mode(
                    qs.get("profile_id"), qs.get("mode")
                )
                include_resolved = qs.get("include_resolved", "false").lower() == "true"
                mistakes = db.list_srs_mistakes(
                    profile["id"],
                    mode,
                    include_resolved=include_resolved,
                    db_path=self.db_path,
                )
                self._send_json(HTTPStatus.OK, {"mistakes": mistakes})
                return

            if path == "/api/cg":
                profile, mode = self._require_profile_and_mode(
                    qs.get("profile_id"), qs.get("mode")
                )
                unlocks = db.list_cg_unlocks(profile["id"], mode, db_path=self.db_path)
                self._send_json(HTTPStatus.OK, {"unlocks": unlocks, "cgs": unlocks})
                return

            if path == "/api/settings":
                settings = db.get_settings(mask_secrets=True, db_path=self.db_path)
                self._send_json(HTTPStatus.OK, {"settings": settings})
                return

            if path == "/api/comfyui/status":
                status_payload = self._check_comfyui_status(qs.get("url", ""))
                self._send_json(HTTPStatus.OK, status_payload)
                return

            if path == "/api/network-info":
                bound_port = int(self.server.server_address[1])
                lan_ips = discover_lan_ipv4s()
                self._send_json(
                    HTTPStatus.OK,
                    {
                        "local_url": f"http://127.0.0.1:{bound_port}",
                        "lan_urls": [f"http://{ip}:{bound_port}" for ip in lan_ips],
                        "port": bound_port,
                    },
                )
                return

            raise LookupError("요청한 API 엔드포인트를 찾을 수 없습니다.")
        except Exception as exc:
            self._dispatch_error(exc)

    def do_POST(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path

        try:
            body = self._read_json_body()

            if path == "/api/profiles":
                profile = db.create_profile(
                    name=body.get("name", ""),
                    gender=body.get("gender", ""),
                    dob=body.get("dob", ""),
                    honorific=body.get("honorific", "선배"),
                    pin=body.get("pin"),
                    db_path=self.db_path,
                )
                self._send_json(HTTPStatus.CREATED, {"profile": profile})
                return

            if path.startswith("/api/profiles/") and path.endswith("/verify-pin"):
                pid = unquote(
                    path[len("/api/profiles/") : -len("/verify-pin")]
                ).strip("/")
                profile = db.get_profile(
                    pid, include_pin_hash=True, db_path=self.db_path
                )
                if profile is None:
                    raise LookupError("프로필을 찾을 수 없습니다.")
                if not profile.get("pin_hash"):
                    self._send_json(HTTPStatus.OK, {"valid": True, "has_pin": False})
                    return
                pin = str(body.get("pin") or "")
                valid = age_gate.verify_pin(pin, profile["pin_hash"])
                self._send_json(HTTPStatus.OK, {"valid": valid, "has_pin": True})
                return

            if path == "/api/packs/upload":
                target_mode = body.get("target_mode") or "youth"
                profile, clean_mode = self._resolve_profile_and_mode(
                    body.get("profile_id"), target_mode
                )
                body["target_mode"] = clean_mode
                settings = db.get_settings(mask_secrets=False, db_path=self.db_path)
                parsed_pack = parser_engine.parse_study_payload(
                    body,
                    gemini_api_key=settings.get("gemini_api_key", ""),
                    gemini_model=settings.get("gemini_model", "gemini-2.5-flash"),
                    use_gemini=bool(body.get("use_gemini", settings.get("use_gemini", False))),
                )
                saved = db.create_pack(
                    title=parsed_pack["title"],
                    subject=parsed_pack["subject"],
                    target_mode=parsed_pack["target_mode"],
                    concepts=parsed_pack["concepts"],
                    questions=parsed_pack["questions"],
                    source_type=parsed_pack.get("source_type", "upload"),
                    created_by=profile["id"] if profile else None,
                    db_path=self.db_path,
                )
                self._send_json(
                    HTTPStatus.CREATED,
                    {
                        "pack": saved,
                        "parser_used": parsed_pack.get("parser_used", "offline"),
                        "fallback_reason": parsed_pack.get("fallback_reason"),
                    },
                )
                return

            if path == "/api/packs/import":
                raw_pack = body.get("pack") if isinstance(body.get("pack"), dict) else body
                target_mode = body.get("target_mode") or raw_pack.get("target_mode") or "youth"
                profile, clean_mode = self._resolve_profile_and_mode(
                    body.get("profile_id"), target_mode
                )
                concepts = raw_pack.get("concepts")
                questions = raw_pack.get("questions")
                if not isinstance(concepts, list) or not isinstance(questions, list):
                    raise ValueError("가져올 JSON에는 concepts와 questions 배열이 포함되어야 합니다.")

                saved = db.create_pack(
                    title=raw_pack.get("title") or "가져온 스터디 팩",
                    subject=raw_pack.get("subject") or "일반 학습",
                    target_mode=clean_mode,
                    concepts=concepts,
                    questions=questions,
                    source_type="import",
                    created_by=profile["id"] if profile else None,
                    db_path=self.db_path,
                )
                self._send_json(HTTPStatus.CREATED, {"pack": saved})
                return

            if path == "/api/state":
                profile, mode = self._require_profile_and_mode(
                    body.get("profile_id"), body.get("mode")
                )
                nested = body.get("state") if isinstance(body.get("state"), dict) else None
                stats = nested if nested is not None else (body.get("stats") or {})
                pack_id = (
                    body.get("pack_id")
                    or (nested.get("pack_id") if nested else None)
                    or ("demo_adult_pack" if mode == "adult" else "demo_youth_pack")
                )
                day = body.get("day", nested.get("day", 1) if nested else 1)
                phase = body.get("phase", nested.get("phase", "morning") if nested else "morning")

                saved = db.save_game_state(
                    profile_id=profile["id"],
                    mode=mode,
                    pack_id=str(pack_id),
                    day=int(day),
                    phase=str(phase),
                    stats=stats if isinstance(stats, dict) else {},
                    db_path=self.db_path,
                )
                self._send_json(HTTPStatus.OK, {"state": saved})
                return

            if path == "/api/saves":
                profile, mode = self._require_profile_and_mode(
                    body.get("profile_id"), body.get("mode")
                )
                state_obj = body.get("state") if isinstance(body.get("state"), dict) else {}
                slot_name = (
                    body.get("slot_name")
                    or body.get("label")
                    or (f"슬롯 {body.get('slot')}" if body.get("slot") is not None else "")
                    or f"Day {int(body.get('day', state_obj.get('day', 1)))} 세이브"
                )
                pack_id = (
                    body.get("pack_id")
                    or state_obj.get("pack_id")
                    or ("demo_adult_pack" if mode == "adult" else "demo_youth_pack")
                )
                day = int(body.get("day", state_obj.get("day", 1)))
                phase = str(body.get("phase", state_obj.get("phase", "morning")))
                saved = db.create_save_slot(
                    profile_id=profile["id"],
                    mode=mode,
                    slot_name=str(slot_name),
                    pack_id=str(pack_id),
                    day=day,
                    phase=phase,
                    state=state_obj,
                    db_path=self.db_path,
                )
                self._send_json(HTTPStatus.CREATED, {"save": saved})
                return

            if path == "/api/srs/record":
                profile, mode = self._require_profile_and_mode(
                    body.get("profile_id"), body.get("mode")
                )
                pack_id = str(
                    body.get("pack_id")
                    or ("demo_adult_pack" if mode == "adult" else "demo_youth_pack")
                )
                question = body.get("question")
                if not isinstance(question, dict):
                    qid = body.get("question_id")
                    if not qid:
                        raise ValueError("question 또는 question_id가 필요합니다.")
                    question = {"id": str(qid)}
                if body.get("question_id") and "id" not in question:
                    question["id"] = str(body["question_id"])
                if body.get("char_id") and "char_id" not in question:
                    question["char_id"] = str(body["char_id"])

                mistake = db.record_srs_mistake(
                    profile_id=profile["id"],
                    mode=mode,
                    pack_id=pack_id,
                    question=question,
                    db_path=self.db_path,
                )
                self._send_json(HTTPStatus.OK, {"mistake": mistake})
                return

            if path == "/api/srs/resolve":
                profile, mode = self._require_profile_and_mode(
                    body.get("profile_id"), body.get("mode")
                )
                mistake = db.resolve_srs_mistake(
                    profile_id=profile["id"],
                    mode=mode,
                    mistake_id=body.get("mistake_id"),
                    question_id=body.get("question_id"),
                    pack_id=body.get("pack_id"),
                    db_path=self.db_path,
                )
                if mistake is None:
                    raise LookupError("해결할 오답 기록을 찾을 수 없습니다.")
                self._send_json(HTTPStatus.OK, {"mistake": mistake})
                return

            if path == "/api/cg/unlock":
                profile, mode = self._require_profile_and_mode(
                    body.get("profile_id"), body.get("mode")
                )
                unlock = db.unlock_cg(
                    profile_id=profile["id"],
                    mode=mode,
                    cg_id=str(body.get("cg_id") or ""),
                    character_id=body.get("character_id") or body.get("char_id"),
                    db_path=self.db_path,
                )
                self._send_json(HTTPStatus.OK, {"unlock": unlock})
                return

            if path == "/api/settings":
                settings = db.update_settings(body, db_path=self.db_path)
                self._send_json(HTTPStatus.OK, {"settings": settings})
                return

            if path == "/api/assets/upload":
                result = self._handle_asset_upload(body)
                self._send_json(HTTPStatus.OK, result)
                return

            raise LookupError("요청한 API 엔드포인트를 찾을 수 없습니다.")
        except Exception as exc:
            self._dispatch_error(exc)

    def do_PUT(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path

        try:
            body = self._read_json_body()
            if path.startswith("/api/packs/"):
                pack_id = unquote(path[len("/api/packs/") :]).strip("/")
                existing = db.get_pack(pack_id, db_path=self.db_path)
                if existing is None:
                    raise LookupError("스터디 팩을 찾을 수 없습니다.")
                req_mode = body.get("target_mode") or existing["target_mode"]
                self._resolve_profile_and_mode(body.get("profile_id"), existing["target_mode"])
                self._resolve_profile_and_mode(body.get("profile_id"), req_mode)

                updated = db.update_pack(pack_id, body, db_path=self.db_path)
                self._send_json(HTTPStatus.OK, {"pack": updated})
                return

            raise LookupError("요청한 API 엔드포인트를 찾을 수 없습니다.")
        except Exception as exc:
            self._dispatch_error(exc)

    def do_DELETE(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path
        qs = {k: v[0] for k, v in parse_qs(parsed.query).items() if v}

        try:
            if path.startswith("/api/profiles/"):
                pid = unquote(path[len("/api/profiles/") :]).strip("/")
                deleted = db.delete_profile(pid, db_path=self.db_path)
                if not deleted:
                    raise LookupError("프로필을 찾을 수 없습니다.")
                self._send_json(HTTPStatus.OK, {"deleted": True})
                return

            if path.startswith("/api/packs/"):
                pack_id = unquote(path[len("/api/packs/") :]).strip("/")
                existing = db.get_pack(pack_id, db_path=self.db_path)
                if existing is None:
                    raise LookupError("스터디 팩을 찾을 수 없습니다.")
                self._resolve_profile_and_mode(qs.get("profile_id"), existing["target_mode"])
                deleted = db.delete_pack(pack_id, db_path=self.db_path)
                if not deleted:
                    raise LookupError("스터디 팩을 찾을 수 없습니다.")
                self._send_json(HTTPStatus.OK, {"deleted": True})
                return

            if path.startswith("/api/saves/"):
                save_id = unquote(path[len("/api/saves/") :]).strip("/")
                existing = db.get_save_slot(save_id, db_path=self.db_path)
                if existing is None:
                    raise LookupError("저장 슬롯을 찾을 수 없습니다.")
                self._resolve_profile_and_mode(qs.get("profile_id"), existing["mode"])
                deleted = db.delete_save_slot(save_id, db_path=self.db_path)
                if not deleted:
                    raise LookupError("저장 슬롯을 찾을 수 없습니다.")
                self._send_json(HTTPStatus.OK, {"deleted": True})
                return

            raise LookupError("요청한 API 엔드포인트를 찾을 수 없습니다.")
        except Exception as exc:
            self._dispatch_error(exc)


class StudyRomanceServer(ThreadingHTTPServer):
    allow_reuse_address = True

    def __init__(
        self,
        server_address: tuple[str, int],
        db_path: Path | str = db.DEFAULT_DB_PATH,
        public_dir: Path | str = PUBLIC_DIR,
    ):
        self.db_path = Path(db_path)
        self.public_dir = Path(public_dir)
        db.init_db(self.db_path)
        super().__init__(server_address, StudyRomanceHandler)


def create_server(
    host: str | None = None,
    port: int | None = None,
    db_path: Path | str = db.DEFAULT_DB_PATH,
    public_dir: Path | str = PUBLIC_DIR,
) -> StudyRomanceServer:
    resolved_host = os.environ.get("HOST", "0.0.0.0") if host is None else host
    resolved_port = int(os.environ.get("PORT", 8765)) if port is None else int(port)
    return StudyRomanceServer((resolved_host, resolved_port), db_path=db_path, public_dir=public_dir)


def main() -> None:
    server = create_server()
    host, port = server.server_address
    print(f"Study Romance VN server running at http://127.0.0.1:{port}/ (bind={host})", flush=True)
    for ip in discover_lan_ipv4s():
        print(f"Mobile Wi-Fi LAN URL: http://{ip}:{port}/", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
