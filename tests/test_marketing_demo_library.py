"""Focused checks for marketing demo-library helpers."""

# ruff: noqa: E402

from __future__ import annotations

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "marketing" / "python"))

from generate_demo_library import BASE_LAT, BASE_LON, write_srt  # noqa: E402
from generate_music import generate_music  # noqa: E402


def test_demo_srt_uses_sanitized_fixture_coordinates(tmp_path: Path) -> None:
    dest = tmp_path / "DJI_20240615120000_0001_D.srt"
    write_srt(dest, BASE_LAT, BASE_LON, duration_s=4.0)
    text = dest.read_text(encoding="utf-8")
    assert "[latitude: 47.376900]" in text
    assert "[longitude: 8.541700]" in text
    assert "rel_alt:" in text


def test_original_music_fallback_writes_wav(tmp_path: Path) -> None:
    dest = tmp_path / "underscore.wav"
    generate_music(dest, duration_s=1.0)
    assert dest.exists()
    assert dest.stat().st_size > 1000
