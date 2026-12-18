"""One-command local marketing video generation for Orga Drone."""

# ruff: noqa: E402

from __future__ import annotations

import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
REPO = ROOT.parent
PYTHON_DIR = ROOT / "python"
sys.path.insert(0, str(PYTHON_DIR))

import fetch_assets  # noqa: E402
import ffmpeg_util  # noqa: E402
import generate_demo_library  # noqa: E402
import generate_fallback_broll  # noqa: E402
import generate_music  # noqa: E402
import seed_app  # noqa: E402
import validate_artifacts  # noqa: E402


def run(cmd: list[str], cwd: Path | None = None, env: dict[str, str] | None = None) -> None:
    print("+", " ".join(cmd))
    subprocess.run(cmd, check=True, cwd=str(cwd or REPO), env=env)


def ffmpeg(args: list[str]) -> None:
    run([ffmpeg_util.ffmpeg_exe(), "-y", *args])


def ensure_npm() -> None:
    npm = shutil.which("npm")
    if not npm:
        raise RuntimeError("npm is required for Playwright and Remotion.")
    marker = ROOT / "node_modules" / "remotion"
    if not marker.exists():
        run([npm, "install"], cwd=ROOT)
    npx = shutil.which("npx")
    browser = Path.home() / "AppData" / "Local" / "ms-playwright"
    installed = any(browser.glob("chromium-*")) if browser.exists() else False
    if npx and not installed:
        run([npx, "playwright", "install", "chromium"], cwd=ROOT)


def prepare_public(work: Path, footage: dict[str, Path]) -> None:
    public = ROOT / "public"
    generated = public / "generated"
    brand = public / "brand"
    fonts = public / "fonts"
    captures = public / "captures"
    for folder in (generated, brand, fonts, captures):
        folder.mkdir(parents=True, exist_ok=True)

    logo_src = REPO / "src" / "orga_drone" / "static" / "icons" / "orga-drone.png"
    shutil.copy2(logo_src, brand / "orga-drone.png")
    font_src = REPO / "src" / "orga_drone" / "static" / "fonts"
    for name in (
        "outfit-latin-500.woff2",
        "outfit-latin-700.woff2",
        "sora-latin-700.woff2",
    ):
        shutil.copy2(font_src / name, fonts / name)

    intro_a = footage.get("aerial-valley")
    intro_b = footage.get("alpine-flyover")
    intro_out_a = generated / "intro-a.mp4"
    intro_out_b = generated / "intro-b.mp4"
    underscore = generated / "underscore.mp3"
    if intro_a and intro_a.exists() and not intro_out_a.exists():
        ffmpeg(
            [
                "-i",
                str(intro_a),
                "-t",
                "8",
                "-an",
                "-vf",
                "scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,fps=30",
                "-c:v",
                "libx264",
                "-pix_fmt",
                "yuv420p",
                str(intro_out_a),
            ]
        )
    elif not intro_out_a.exists():
        generate_fallback_broll.generate_broll(intro_out_a, duration_s=8)
    if intro_b and intro_b.exists() and not intro_out_b.exists():
        ffmpeg(
            [
                "-i",
                str(intro_b),
                "-t",
                "8",
                "-an",
                "-vf",
                "scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,fps=30",
                "-c:v",
                "libx264",
                "-pix_fmt",
                "yuv420p",
                str(intro_out_b),
            ]
        )
    elif not intro_out_b.exists():
        generate_fallback_broll.generate_broll(intro_out_b, duration_s=8)

    music_src = footage.get("music")
    if music_src and music_src.exists() and not underscore.exists():
        ffmpeg(
            [
                "-i",
                str(music_src),
                "-t",
                "54",
                "-af",
                "afade=t=in:st=0:d=1.2,afade=t=out:st=51.5:d=2.5,volume=0.9",
                "-c:a",
                "libmp3lame",
                str(underscore),
            ]
        )
    elif not underscore.exists():
        wav = work / "music" / "original-underscore.wav"
        generate_music.generate_music(wav, duration_s=54)
        ffmpeg(["-i", str(wav), "-c:a", "libmp3lame", str(underscore)])


def convert_captures(capture_dir: Path) -> None:
    public_captures = ROOT / "public" / "captures"
    public_captures.mkdir(parents=True, exist_ok=True)
    for webm in capture_dir.glob("*.webm"):
        dest = public_captures / (webm.stem + ".mp4")
        ffmpeg(
            [
                "-i",
                str(webm),
                "-an",
                "-c:v",
                "libx264",
                "-pix_fmt",
                "yuv420p",
                "-crf",
                "18",
                str(dest),
            ]
        )
    for png in capture_dir.glob("*.png"):
        shutil.copy2(png, public_captures / png.name)


def render_all() -> None:
    npx = shutil.which("npx")
    if not npx:
        raise RuntimeError("npx is required to render Remotion compositions.")
    output = ROOT / "output"
    output.mkdir(parents=True, exist_ok=True)
    jobs = [
        ("TrailerLandscape", output / "trailer-1080p.mp4"),
        ("TrailerVertical", output / "trailer-vertical.mp4"),
        ("PreviewOrganize", output / "preview-organize.mp4"),
        ("PreviewExplore", output / "preview-explore.mp4"),
        ("PreviewCreate", output / "preview-create.mp4"),
    ]
    for composition, dest in jobs:
        run(
            [
                npx,
                "remotion",
                "render",
                "src/index.ts",
                composition,
                str(dest),
                "--overwrite",
            ],
            cwd=ROOT,
        )
        polished = dest.with_suffix(".faststart.mp4")
        ffmpeg(
            [
                "-i",
                str(dest),
                "-c:v",
                "libx264",
                "-pix_fmt",
                "yuv420p",
                "-profile:v",
                "high",
                "-crf",
                "18",
                "-c:a",
                "aac",
                "-b:a",
                "192k",
                "-color_range",
                "tv",
                "-colorspace",
                "bt709",
                "-color_primaries",
                "bt709",
                "-color_trc",
                "bt709",
                "-movflags",
                "+faststart",
                str(polished),
            ]
        )
        polished.replace(dest)


def main() -> int:
    work = ROOT / "work"
    work.mkdir(parents=True, exist_ok=True)
    print("Ensuring marketing toolchain...")
    ensure_npm()
    footage = fetch_assets.ensure_assets(work)
    library_dir = work / "demo-library"
    print("Building deterministic demo library...")
    usable = {key: path for key, path in footage.items() if key != "music" and path.exists()}
    if len(usable) < 4:
        raise RuntimeError("Demo footage is incomplete. Check marketing/config/assets.json.")
    if (library_dir / "manifest.json").exists():
        print("Reusing existing demo library.")
    else:
        generate_demo_library.build_demo_library(library_dir, usable)
    prepare_public(work, footage)

    data_dir = work / "app-data"
    if data_dir.exists():
        shutil.rmtree(data_dir)
    data_dir.mkdir(parents=True)
    port = seed_app.free_port()
    export_path = work / "export" / "studio-story.mp4"
    proc = seed_app.start_app(data_dir, port)
    client = seed_app.AppClient(f"http://127.0.0.1:{port}")
    try:
        seed_app.wait_health(client)
        print("Seeding isolated library and exporting a Studio story...")
        manifest = seed_app.seed_library(client, library_dir, export_path)
        manifest_path = work / "manifest.json"
        manifest_path.write_text(json.dumps(manifest, indent=2), encoding="utf-8")

        capture_dir = work / "captures"
        if capture_dir.exists():
            shutil.rmtree(capture_dir)
        capture_dir.mkdir(parents=True)
        env = os.environ.copy()
        env["MARKETING_BASE_URL"] = f"http://127.0.0.1:{port}"
        env["MARKETING_CAPTURE_DIR"] = str(capture_dir)
        env["MARKETING_MANIFEST"] = str(manifest_path)
        node = shutil.which("node")
        if not node:
            raise RuntimeError("node is required for Playwright capture.")
        run([node, str(ROOT / "capture" / "capture.mjs")], cwd=ROOT, env=env)
        convert_captures(capture_dir)

        poster = ROOT / "public" / "generated" / "export-poster.jpg"
        ffmpeg(["-ss", "1.0", "-i", str(export_path), "-frames:v", "1", str(poster)])
        shutil.copy2(export_path, ROOT / "public" / "generated" / "studio-export.mp4")
    finally:
        seed_app.stop_app(proc)

    print("Rendering compositions...")
    render_all()
    result = validate_artifacts.validate(ROOT / "output")
    print(json.dumps(result, indent=2))
    if not result["ok"]:
        return 1
    print(f"Trailer ready: {ROOT / 'output' / 'trailer-1080p.mp4'}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
