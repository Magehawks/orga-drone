"""Validate generated marketing videos."""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

from ffmpeg_util import ffmpeg_exe, repo_root


def probe(path: Path) -> dict[str, object]:
    cmd = [
        ffmpeg_exe(),
        "-hide_banner",
        "-i",
        str(path),
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True)
    text = (proc.stderr or "") + (proc.stdout or "")
    info: dict[str, object] = {"path": str(path), "bytes": path.stat().st_size, "raw": text}
    for line in text.splitlines():
        if "Duration:" in line and "duration_s" not in info:
            stamp = line.split("Duration:", 1)[1].split(",", 1)[0].strip()
            hours, minutes, seconds = stamp.split(":")
            info["duration_s"] = int(hours) * 3600 + int(minutes) * 60 + float(seconds)
        if "Video:" in line and "video" not in info:
            info["video"] = line.strip()
        if "Audio:" in line and "audio" not in info:
            info["audio"] = line.strip()
    return info


def expect(condition: bool, message: str, errors: list[str]) -> None:
    if not condition:
        errors.append(message)


def validate(output_dir: Path) -> dict[str, object]:
    errors: list[str] = []
    expected = {
        "trailer-1080p.mp4": {"width": 1920, "height": 1080, "min_s": 45, "max_s": 60},
        "trailer-vertical.mp4": {"width": 1080, "height": 1920, "min_s": 45, "max_s": 60},
        "preview-organize.mp4": {"width": 1920, "height": 1080, "min_s": 10, "max_s": 15},
        "preview-explore.mp4": {"width": 1920, "height": 1080, "min_s": 10, "max_s": 15},
        "preview-create.mp4": {"width": 1920, "height": 1080, "min_s": 10, "max_s": 15},
    }
    reports = {}
    for name, rules in expected.items():
        path = output_dir / name
        expect(path.exists(), f"Missing {name}", errors)
        if not path.exists():
            continue
        info = probe(path)
        reports[name] = {k: v for k, v in info.items() if k != "raw"}
        expect(path.stat().st_size > 200_000, f"{name} is too small", errors)
        duration = float(info.get("duration_s") or 0)
        expect(
            rules["min_s"] <= duration <= rules["max_s"],
            f"{name} duration {duration:.2f}s outside {rules['min_s']}-{rules['max_s']}",
            errors,
        )
        video = str(info.get("video") or "")
        expect("h264" in video.lower() or "avc1" in video.lower(), f"{name} is not H.264", errors)
        expect(
            f"{rules['width']}x{rules['height']}" in video,
            f"{name} resolution mismatch: {video}",
            errors,
        )
        expect("Audio:" in str(info.get("raw") or "") or bool(info.get("audio")), f"{name} has no audio", errors)
    result = {"ok": not errors, "errors": errors, "artifacts": reports}
    (output_dir / "validation.json").write_text(json.dumps(result, indent=2), encoding="utf-8")
    return result


def main() -> int:
    output_dir = repo_root() / "marketing" / "output"
    result = validate(output_dir)
    print(json.dumps(result, indent=2))
    return 0 if result["ok"] else 1


if __name__ == "__main__":
    sys.exit(main())
