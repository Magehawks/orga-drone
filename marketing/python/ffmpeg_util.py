"""Locate the project FFmpeg binary used by Orga Drone."""

from __future__ import annotations

import shutil
from pathlib import Path


def ffmpeg_exe() -> str:
    found = shutil.which("ffmpeg")
    if found:
        return found
    try:
        import imageio_ffmpeg
    except ImportError as exc:  # pragma: no cover - environment guard
        raise RuntimeError(
            "FFmpeg is required. Install imageio-ffmpeg with the app dependencies."
        ) from exc
    return imageio_ffmpeg.get_ffmpeg_exe()


def repo_root() -> Path:
    return Path(__file__).resolve().parents[2]
