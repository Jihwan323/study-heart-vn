"""Age gate, Korean full age calculation, mode enforcement, and PBKDF2 PIN hashing."""

from __future__ import annotations

from datetime import date
import hashlib
import hmac
import os


MIN_BIRTH_YEAR = 1900
ADULT_AGE = 19
PIN_ITERATIONS = 200_000


def parse_dob(dob_str: str) -> date:
    """Parse YYYY-MM-DD date string and validate range."""
    if not isinstance(dob_str, str) or len(dob_str.strip()) != 10:
        raise ValueError("생년월일은 YYYY-MM-DD 형식이어야 합니다.")
    cleaned = dob_str.strip()
    try:
        dob = date.fromisoformat(cleaned)
    except ValueError as exc:
        raise ValueError("유효하지 않은 생년월일입니다.") from exc
    if dob.year < MIN_BIRTH_YEAR:
        raise ValueError("생년월일 연도가 올바르지 않습니다.")
    return dob


def calculate_age(dob_str: str, today: date | None = None) -> int:
    """Calculate Korean full age (만 나이) from YYYY-MM-DD."""
    ref_today = today or date.today()
    dob = parse_dob(dob_str)
    if dob > ref_today:
        raise ValueError("생년월일은 미래 날짜일 수 없습니다.")
    age = ref_today.year - dob.year - (
        (ref_today.month, ref_today.day) < (dob.month, dob.day)
    )
    return age


def is_adult_dob(dob_str: str, today: date | None = None) -> bool:
    """Return True iff Korean full age is >= 19."""
    return calculate_age(dob_str, today=today) >= ADULT_AGE


def assert_mode_allowed(profile: dict | None, requested_mode: str) -> str:
    """Verify profile is allowed to access requested_mode ('youth' or 'adult').

    Raises PermissionError (mapped to HTTP 403) when a minor requests adult mode.
    """
    if requested_mode is None:
        return "youth"
    mode = str(requested_mode).strip().lower()
    if mode not in ("youth", "adult"):
        raise ValueError(f"지원하지 않는 모드입니다: {requested_mode}")

    if mode == "adult":
        if not profile:
            raise PermissionError("성인 모드는 프로필 선택이 필요합니다.")
        is_adult = bool(profile.get("is_adult"))
        dob_val = profile.get("dob")
        if dob_val:
            is_adult = is_adult and is_adult_dob(str(dob_val))
        if not is_adult:
            raise PermissionError("만 19세 이상 성인 프로필만 19+ 성인 모드에 접근할 수 있습니다.")
    return mode


def hash_pin(pin: str) -> str:
    """Hash a profile PIN using PBKDF2-HMAC-SHA256."""
    if not isinstance(pin, str):
        raise ValueError("PIN은 문자열이어야 합니다.")
    cleaned = pin.strip()
    if len(cleaned) < 4 or len(cleaned) > 16:
        raise ValueError("PIN은 4자리 이상 16자리 이하로 입력해주세요.")
    salt = os.urandom(16)
    dk = hashlib.pbkdf2_hmac("sha256", cleaned.encode("utf-8"), salt, PIN_ITERATIONS)
    return f"pbkdf2_sha256${PIN_ITERATIONS}${salt.hex()}${dk.hex()}"


def verify_pin(pin: str, stored_hash: str | None) -> bool:
    """Verify a candidate PIN against a stored PBKDF2-HMAC-SHA256 hash."""
    if not stored_hash or not isinstance(pin, str):
        return False
    parts = stored_hash.split("$")
    if len(parts) != 4 or parts[0] != "pbkdf2_sha256":
        return False
    try:
        iterations = int(parts[1])
        salt = bytes.fromhex(parts[2])
        expected = bytes.fromhex(parts[3])
    except ValueError:
        return False

    candidate = hashlib.pbkdf2_hmac(
        "sha256", pin.strip().encode("utf-8"), salt, iterations
    )
    return hmac.compare_digest(candidate, expected)
