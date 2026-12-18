# Orga Drone marketing video pipeline

Local production pipeline for product videos. It records the real application UI,
composes a cinematic trailer, and writes platform MP4 files. It does not change
product UI or business logic.

## One command

From the repository root, with the project virtualenv active and Node 22+ available:

```bash
python marketing/generate.py
```

The command:

1. Downloads licensed demo footage and music into `marketing/work/` when missing.
2. Builds a deterministic demo library with sanitized GPS metadata.
3. Starts Orga Drone against an isolated `ORGA_DRONE_DATA_DIR`.
4. Seeds the library, creates a Studio project and exports a real MP4.
5. Records actual UI interactions with Playwright.
6. Renders the trailer and feature previews with Remotion.
7. Encodes H.264/AAC MP4 files with FFmpeg and validates the artifacts.

Primary output:

| File | Format |
|---|---|
| `marketing/output/trailer-1080p.mp4` | 1920×1080, 16:9, 45–60 s |
| `marketing/output/trailer-vertical.mp4` | 1080×1920, 9:16, adapted layout |
| `marketing/output/preview-organize.mp4` | 12 s feature preview |
| `marketing/output/preview-explore.mp4` | 12 s feature preview |
| `marketing/output/preview-create.mp4` | 12 s feature preview |

## Replace demo footage

Put licensed replacement clips in `marketing/work/footage/` using the filenames in
`marketing/config/assets.json`, or edit the URLs in that file. Branding, tagline
and URLs live in `marketing/config/product.json`.

If a download fails, the pipeline can fall back to original generated B-roll and
original generated music. Those fallbacks are labeled as generated material, not
as Orga Drone camera output.

## Privacy

The pipeline never opens the user's real library. Demo GPS values reuse the
sanitized coordinates from `tests/fixtures/dji_srt_hud_sample.srt`. Do not point
the capture step at a private media folder.

Map tiles may be fetched from OpenStreetMap during capture and cached in the
isolated data directory.

## Requirements

- Python environment used by Orga Drone (`.venv`)
- Node.js 22+
- Network access for first-time footage/music download, Playwright/Remotion
  packages, and optional map tiles
- No paid video API

Remotion is free for individuals and teams of up to 3 people. Larger companies
need a Remotion company license. See `marketing/LICENSES.md`.

## Optional GitHub Actions

`.github/workflows/marketing-video.yml` is manual (`workflow_dispatch`) only.
Default pull-request CI does not render marketing videos.
