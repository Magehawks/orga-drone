"""Build a deterministic demo library from licensed stock footage.

GPS values reuse the sanitized Zurich fixture coordinates already present in
tests/fixtures/dji_srt_hud_sample.srt. They are demo metadata, not a user flight.
"""

from __future__ import annotations

import json
import subprocess
from pathlib import Path

from PIL import Image

from ffmpeg_util import ffmpeg_exe

# Sanitized demo coordinates from the existing HUD SRT fixture.
BASE_LAT = 47.3769
BASE_LON = 8.5417

SESSIONS = [
    {
        "stamp": "20240615120000",
        "seq_start": 1,
        "source": "aerial-valley",
        "lat": BASE_LAT,
        "lon": BASE_LON,
        "label": "Valley session",
    },
    {
        "stamp": "20240720143000",
        "seq_start": 11,
        "source": "alpine-flyover",
        "lat": BASE_LAT + 0.012,
        "lon": BASE_LON + 0.018,
        "label": "Alpine session",
    },
    {
        "stamp": "20240803180000",
        "seq_start": 21,
        "source": "autumn-valley",
        "lat": BASE_LAT - 0.009,
        "lon": BASE_LON + 0.011,
        "label": "Autumn session",
    },
    {
        "stamp": "20240912101500",
        "seq_start": 31,
        "source": "ridge",
        "lat": BASE_LAT + 0.006,
        "lon": BASE_LON - 0.014,
        "label": "Ridge session",
    },
]


def _run(cmd: list[str]) -> None:
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)


def _decimal_to_dms(value: float) -> tuple[float, float, float]:
    absolute = abs(value)
    degrees = int(absolute)
    minutes_full = (absolute - degrees) * 60.0
    minutes = int(minutes_full)
    seconds = (minutes_full - minutes) * 60.0
    return float(degrees), float(minutes), float(seconds)


def write_gps_exif(path: Path, lat: float, lon: float, alt: float = 420.0) -> None:
    image = Image.open(path)
    exif = image.getexif()
    lat_d, lat_m, lat_s = _decimal_to_dms(lat)
    lon_d, lon_m, lon_s = _decimal_to_dms(lon)
    gps = {
        1: "N" if lat >= 0 else "S",
        2: (lat_d, lat_m, lat_s),
        3: "E" if lon >= 0 else "W",
        4: (lon_d, lon_m, lon_s),
        5: 0,
        6: alt,
    }
    exif[0x8825] = gps
    image.save(path, exif=exif, quality=90)


def write_srt(path: Path, lat: float, lon: float, duration_s: float = 8.0) -> None:
    lines: list[str] = []
    steps = max(4, int(duration_s))
    for index in range(steps):
        start = index
        end = index + 1
        cue_lat = lat + index * 0.00018
        cue_lon = lon + index * 0.00014
        rel_alt = 8.0 + index * 1.4
        lines.extend(
            [
                str(index + 1),
                f"00:00:{start:02d},000 --> 00:00:{end:02d},000",
                f"FrameCnt: {index * 30 + 1} 2024-06-15 12:00:{start:02d}.000",
                (
                    f"[latitude: {cue_lat:.6f}] [longitude: {cue_lon:.6f}] "
                    f"[rel_alt: {rel_alt:.3f} abs_alt: {408.0 + rel_alt:.3f}]"
                ),
                "",
            ]
        )
    path.write_text("\n".join(lines), encoding="utf-8")


def _transcode_clip(src: Path, dest: Path, start_s: float, duration_s: float) -> None:
    _run(
        [
            ffmpeg_exe(),
            "-y",
            "-ss",
            f"{start_s:.2f}",
            "-t",
            f"{duration_s:.2f}",
            "-i",
            str(src),
            "-an",
            "-vf",
            "scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,fps=30",
            "-c:v",
            "libx264",
            "-pix_fmt",
            "yuv420p",
            "-crf",
            "18",
            str(dest),
        ]
    )


def _extract_photo(src: Path, dest: Path, at_s: float) -> None:
    _run(
        [
            ffmpeg_exe(),
            "-y",
            "-ss",
            f"{at_s:.2f}",
            "-i",
            str(src),
            "-frames:v",
            "1",
            "-vf",
            "scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080",
            str(dest),
        ]
    )


def build_demo_library(library_dir: Path, footage: dict[str, Path]) -> dict[str, object]:
    if library_dir.exists():
        for child in library_dir.rglob("*"):
            if child.is_file():
                child.unlink()
    library_dir.mkdir(parents=True, exist_ok=True)
    created: list[str] = []
    for session in SESSIONS:
        source = footage[session["source"]]
        video_name = f"DJI_{session['stamp']}_{session['seq_start']:04d}_D.mp4"
        video_path = library_dir / video_name
        _transcode_clip(source, video_path, start_s=0.4, duration_s=8.0)
        write_srt(video_path.with_suffix(".srt"), session["lat"], session["lon"], 8.0)
        created.append(video_name)
        for offset, photo_at in enumerate((1.2, 3.4, 5.6), start=1):
            photo_name = (
                f"DJI_{session['stamp']}_{session['seq_start'] + offset:04d}_D.jpg"
            )
            photo_path = library_dir / photo_name
            _extract_photo(source, photo_path, photo_at)
            write_gps_exif(
                photo_path,
                session["lat"] + offset * 0.0003,
                session["lon"] + offset * 0.0002,
            )
            created.append(photo_name)
    manifest = {
        "library_dir": str(library_dir),
        "files": created,
        "gps_note": "Sanitized demo coordinates from tests/fixtures/dji_srt_hud_sample.srt",
    }
    (library_dir / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    return manifest


if __name__ == "__main__":
    raise SystemExit("Run through marketing/generate.py")
