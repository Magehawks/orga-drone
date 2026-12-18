"""Download licensed demo footage and music, with a local cache."""

from __future__ import annotations

import json
import urllib.request
from pathlib import Path

from ffmpeg_util import repo_root


def _download(url: str, dest: Path) -> None:
    dest.parent.mkdir(parents=True, exist_ok=True)
    tmp = dest.with_suffix(dest.suffix + ".part")
    request = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(request, timeout=120) as response, tmp.open("wb") as handle:
        while True:
            chunk = response.read(1024 * 256)
            if not chunk:
                break
            handle.write(chunk)
    tmp.replace(dest)


def ensure_assets(work_dir: Path) -> dict[str, Path]:
    config = json.loads((repo_root() / "marketing" / "config" / "assets.json").read_text(encoding="utf-8"))
    footage_dir = work_dir / "footage"
    music_dir = work_dir / "music"
    resolved: dict[str, Path] = {}
    for clip in config["footage"]:
        dest = footage_dir / clip["filename"]
        if not dest.exists() or dest.stat().st_size < 100_000:
            print(f"Downloading footage {clip['id']}...")
            _download(clip["url"], dest)
        resolved[clip["id"]] = dest
    music_cfg = config["music"]
    music_dest = music_dir / music_cfg["filename"]
    if not music_dest.exists() or music_dest.stat().st_size < 10_000:
        print("Downloading trailer music...")
        try:
            _download(music_cfg["url"], music_dest)
        except OSError as exc:
            print(f"Music download failed ({exc}); original fallback will be generated.")
            music_dest = Path()
    resolved["music"] = music_dest
    return resolved


if __name__ == "__main__":
    ensure_assets(repo_root() / "marketing" / "work")
