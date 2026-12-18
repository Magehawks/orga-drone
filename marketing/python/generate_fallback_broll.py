"""Generate original cinematic aerial-style B-roll when stock footage is missing."""

from __future__ import annotations

import subprocess
from pathlib import Path

import numpy as np

from ffmpeg_util import ffmpeg_exe


def _terrain_frame(width: int, height: int, t: float, seed: int) -> np.ndarray:
    rng = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:height, 0:width]
    nx = xx / width
    ny = yy / height
    drift = 0.08 * t
    ridge = 0.42 + 0.10 * np.sin((nx + drift) * 6.0) + 0.05 * np.sin((nx * 13.0) + seed)
    sky = ny < ridge
    frame = np.zeros((height, width, 3), dtype=np.float32)
    sky_grad = 0.18 + 0.55 * (1.0 - ny)
    frame[..., 0] = np.where(sky, 18 + 40 * sky_grad, 28 + 50 * (ny - ridge))
    frame[..., 1] = np.where(sky, 28 + 70 * sky_grad, 46 + 70 * (1.0 - ny))
    frame[..., 2] = np.where(sky, 48 + 90 * sky_grad, 32 + 30 * (ny - ridge))
    haze = np.clip((ridge + 0.08 - ny) * 4.0, 0.0, 1.0)
    frame *= 0.75 + 0.25 * haze[..., None]
    grain = rng.normal(0.0, 3.5, frame.shape)
    frame = np.clip(frame + grain, 0, 255)
    return frame.astype(np.uint8)


def generate_broll(dest: Path, duration_s: float = 8.0, fps: int = 30) -> Path:
    dest.parent.mkdir(parents=True, exist_ok=True)
    width, height = 1920, 1080
    frames = int(duration_s * fps)
    raw = dest.with_suffix(".rgb")
    with raw.open("wb") as handle:
        for index in range(frames):
            frame = _terrain_frame(width, height, index / fps, seed=17)
            handle.write(frame.tobytes())
    cmd = [
        ffmpeg_exe(),
        "-y",
        "-f",
        "rawvideo",
        "-pix_fmt",
        "rgb24",
        "-s",
        f"{width}x{height}",
        "-r",
        str(fps),
        "-i",
        str(raw),
        "-an",
        "-c:v",
        "libx264",
        "-pix_fmt",
        "yuv420p",
        "-crf",
        "18",
        str(dest),
    ]
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    raw.unlink(missing_ok=True)
    return dest
