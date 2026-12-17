"""Deterministic Studio Quick Looks (Issue #175).

Looks are named presets of the existing image sliders. Applying a look
**replaces** the four basic correction values for that Story clip. It does not
touch technical LUT conversion, creative LUTs, overlays, or source files.
A missing or unknown look id means the clip stays on its stored sliders
(custom). Before/after comparison is a preview-only toggle and does not change
saved edits.
"""

from __future__ import annotations

import json
from typing import Mapping

from orga_drone.studio_image import ImageAdjust

LOOK_KEY = "look"
LOOK_IDS = (
    "natural",
    "cinematic",
    "golden_hour",
    "vibrant",
    "cool",
    "black_and_white",
)

# Tuned as starting points for drone footage; users can edit sliders afterward.
_LOOK_VALUES: dict[str, ImageAdjust] = {
    "natural": ImageAdjust(),
    "cinematic": ImageAdjust(exposure=-8, contrast=18, saturation=-12, warmth=8),
    "golden_hour": ImageAdjust(exposure=6, contrast=8, saturation=12, warmth=42),
    "vibrant": ImageAdjust(exposure=2, contrast=16, saturation=38, warmth=4),
    "cool": ImageAdjust(exposure=0, contrast=10, saturation=6, warmth=-36),
    "black_and_white": ImageAdjust(exposure=0, contrast=12, saturation=-100, warmth=0),
}


def quick_looks_preview_model() -> dict[str, object]:
    return {
        "ids": list(LOOK_IDS),
        "values": {key: value.as_dict() for key, value in _LOOK_VALUES.items()},
    }


def look_image_adjust(look_id: str) -> ImageAdjust:
    key = str(look_id or "").strip().lower()
    if key not in _LOOK_VALUES:
        raise ValueError("unknown quick look")
    return _LOOK_VALUES[key]


def _look_id_from_mapping(value: object) -> str:
    if not isinstance(value, str):
        return ""
    key = value.strip().lower()
    return key if key in _LOOK_VALUES else ""


def _creative_preset_id(grade: object) -> str:
    if not isinstance(grade, dict):
        return ""
    extensions = grade.get("extensions")
    if not isinstance(extensions, dict):
        return ""
    preset = extensions.get("creative_preset")
    if not isinstance(preset, dict):
        return ""
    return _look_id_from_mapping(preset.get("id"))


def look_id_from_effect_settings(raw: str | None) -> str:
    try:
        parsed = json.loads(raw) if raw else {}
    except json.JSONDecodeError:
        return ""
    if not isinstance(parsed, dict):
        return ""
    grade = parsed.get("grade")
    # Managed Color Workspace is authoritative: never revive a leftover legacy look.
    if isinstance(grade, dict) and grade.get("evaluator") == "managed-sdr-v1":
        return _creative_preset_id(grade)
    nested = parsed.get(LOOK_KEY)
    if isinstance(nested, dict):
        key = _look_id_from_mapping(nested.get("id"))
        if key:
            return key
    # Incomplete / transitional documents may carry creative_preset without evaluator.
    return _creative_preset_id(grade)


def dump_look_id(existing: str | None, look_id: str) -> str:
    try:
        parsed = json.loads(existing) if existing else {}
    except json.JSONDecodeError:
        parsed = {}
    data = parsed if isinstance(parsed, dict) else {}
    key = str(look_id or "").strip().lower()
    if not key:
        data.pop(LOOK_KEY, None)
    elif key not in _LOOK_VALUES:
        raise ValueError("unknown quick look")
    else:
        data[LOOK_KEY] = {"id": key}
    return json.dumps(data, separators=(",", ":"), sort_keys=True)


def parse_look_payload(payload: Mapping[str, object]) -> str:
    value = payload.get("id", payload.get("look_id", ""))
    if value in ("", None):
        return ""
    if not isinstance(value, str):
        raise ValueError("look id must be a string")
    key = value.strip().lower()
    if key and key not in _LOOK_VALUES:
        raise ValueError("unknown quick look")
    return key


def dump_photo_adjust(
    image: ImageAdjust,
    look_id: str = "",
    *,
    existing: str | None = None,
) -> str:
    """Persist a library-photo grade. Flat ImageAdjust fields; optional look id.

    Older rows store only the four basic sliders. Extra tonal keys and an
    optional ``look`` object are additive and stay compatible with
    ``image_adjust_from_stored``. When ``existing`` is provided, advanced color
    keys (HSL, wheels, LUT, grade) are preserved (#491).
    """
    from orga_drone.photo_color import merge_photo_image_adjust

    return merge_photo_image_adjust(existing, image, look_id=look_id)


def look_id_from_stored(raw: str | None) -> str:
    """Look id saved on a photo meta row. Missing → custom (empty)."""
    return look_id_from_effect_settings(raw)
