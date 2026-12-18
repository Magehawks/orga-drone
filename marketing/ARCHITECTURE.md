# Marketing pipeline architecture

The pipeline is a local production tool beside the product, not a new Orga Drone
runtime service.

```text
licensed demo footage
        │
        ▼
demo library builder  →  isolated Orga Drone app
        │                         │
        │                         ▼
        │                  Playwright UI capture
        │                         │
        ▼                         ▼
   intro B-roll              real UI recordings
        \                       /
         \                     /
          ▼                   ▼
           Remotion compositions
                    │
                    ▼
              FFmpeg H.264/AAC
                    │
                    ▼
         trailer + vertical + previews
```

## Stages

1. **Assets.** `marketing/python/fetch_assets.py` caches licensed stock clips and
   music under `marketing/work/`. Product branding stays in
   `marketing/config/product.json`.
2. **Demo library.** `generate_demo_library.py` transcodes short DJI-named clips,
   writes sibling SRT telemetry and photo GPS EXIF. Source media in the demo
   folder is never modified by the app.
3. **Isolated app.** `seed_app.py` starts Uvicorn with a throwaway data directory,
   adds the demo folder, waits for scan, creates a Studio project, adds clips and
   exports an MP4 through the real Studio export API.
4. **Capture.** `marketing/capture/capture.mjs` drives the real pages: Browse
   filters, Ask the library, Flight map, media Location/flight view, Studio
   gallery, image adjustments, playback and timeline.
5. **Composition.** Remotion scenes live in `marketing/src/`. Landscape and
   vertical trailers share timing and branding, with separate framing and type
   sizes. Feature previews reuse the same captures.
6. **Validation.** `validate_artifacts.py` checks duration, resolution, H.264,
   audio and file size.

## Regeneration

When the UI changes, rerun `python marketing/generate.py`. Captures are rebuilt
from the current app. Scenes can be removed from `marketing/src/Root.tsx` and
`Trailer.tsx` without touching product code.

## Non-goals

- No product UI changes for marketing.
- No default CI rendering.
- No publishing to YouTube, Steam, itch.io or other platforms.
