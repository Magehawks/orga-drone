"""Generate original cinematic underscore when licensed music is unavailable."""

from __future__ import annotations

import math
import wave
from pathlib import Path

import numpy as np


def generate_music(dest: Path, duration_s: float = 60.0, sample_rate: int = 44100) -> Path:
    dest.parent.mkdir(parents=True, exist_ok=True)
    n = int(duration_s * sample_rate)
    t = np.arange(n, dtype=np.float64) / sample_rate
    envelope = np.minimum(1.0, t / 2.5) * np.minimum(1.0, (duration_s - t) / 3.0)
    pad = (
        0.18 * np.sin(2 * math.pi * 110.0 * t)
        + 0.12 * np.sin(2 * math.pi * 164.81 * t)
        + 0.08 * np.sin(2 * math.pi * 196.00 * t)
        + 0.05 * np.sin(2 * math.pi * 246.94 * t)
    )
    pulse = 0.04 * np.sin(2 * math.pi * 55.0 * t) * (0.5 + 0.5 * np.sin(2 * math.pi * 0.25 * t))
    shimmer = 0.02 * np.sin(2 * math.pi * 659.25 * t) * (0.5 + 0.5 * np.sin(2 * math.pi * 0.08 * t))
    audio = np.clip((pad + pulse + shimmer) * envelope, -0.95, 0.95)
    pcm = (audio * 32767.0).astype(np.int16)
    with wave.open(str(dest), "wb") as handle:
        handle.setnchannels(1)
        handle.setsampwidth(2)
        handle.setframerate(sample_rate)
        handle.writeframes(pcm.tobytes())
    return dest


if __name__ == "__main__":
    generate_music(Path("marketing/work/music/original-underscore.wav"))
