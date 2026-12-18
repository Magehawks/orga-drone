# Marketing media and tool licenses

This pipeline uses only local tools and freely licensed demo material. Nothing
here is a claim that stock footage was shot by Orga Drone or by a customer.

## Demo footage

Used as cinematic intro B-roll and as synthetic library media for UI capture.

| Clip | Source | Creator | License |
|---|---|---|---|
| Green river valley and snowcapped mountains | [Pixabay 161528](https://pixabay.com/videos/mountain-landscape-drone-aerial-161528/) | swistakens | [Pixabay Content License](https://pixabay.com/service/license-summary/) |
| Drone video over an autumn alpine valley | [Pixabay 34139](https://pixabay.com/videos/drone-aerial-flyover-forest-34139/) | cwiela | Pixabay Content License |
| Autumn mountain valley aerial | [Pixabay 33906](https://pixabay.com/videos/mountain-aerial-view-drone-autumn-33906/) | newarta | Pixabay Content License |
| Ha Giang mountain ridge aerial video | [Pixabay 173735](https://pixabay.com/videos/aerial-view-drone-mountain-ridge-173735/) | Quankawa | Pixabay Content License |

The Pixabay Content License allows free use, including commercial use, without
attribution. Do not resell the unaltered stock files.

## Music

| Track | Source | License |
|---|---|---|
| Cinematic dark underscore | [Pixabay CDN audio_1808fbf07a](https://cdn.pixabay.com/audio/2022/05/27/audio_1808fbf07a.mp3) | Pixabay Content License |

If the download is unavailable, `generate_music.py` writes an original generated
underscore.

## Fonts and logo

Outfit, Sora and IBM Plex Mono ship with the app under the SIL Open Font License
1.1 (`src/orga_drone/static/fonts/NOTICE.txt`). The Orga Drone logo is the
project icon.

## Software

| Tool | Role | Notes |
|---|---|---|
| Playwright | UI automation and screen recording | Apache-2.0 |
| Remotion | Composition, type and animation | Free for individuals and teams of up to 3 people; company license otherwise. [Remotion license](https://www.remotion.dev/docs/license) |
| FFmpeg | Transcode, posters, final encode | Provided by `imageio-ffmpeg` or a system install |
| OpenStreetMap tiles | Flight map capture | © OpenStreetMap contributors; tiles may be fetched during capture |

## Demo GPS

Flight-map and telemetry shots use sanitized coordinates from
`tests/fixtures/dji_srt_hud_sample.srt`. They are fixture metadata for a demo
library, not a private flight log.
