"""UX24 color-desk layout contracts in app.css / studio markup."""

from __future__ import annotations

from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CSS = (ROOT / "src" / "orga_drone" / "static" / "css" / "app.css").read_text(encoding="utf-8")
STUDIO = (ROOT / "src" / "orga_drone" / "templates" / "studio.html").read_text(encoding="utf-8")


def test_preview_first_min_heights() -> None:
    assert "min-height: min(48vh, 26rem)" in CSS
    assert "min-height: min(64vh, 36rem)" in CSS
    assert "--studio-story-height: 14rem" in CSS


def test_pro_scopes_and_compact_wheels() -> None:
    assert (
        '.studio-image-panel[data-image-mode="pro"] #inspector-image-section-scopes'
        in CSS
    )
    assert (
        ".studio-image-panel[data-image-mode=\"pro\"] .studio-color-wheel" in CSS
        or ".studio-image-panel[data-image-mode='pro'] .studio-color-wheel" in CSS
        or 'data-image-mode="pro"] .studio-color-wheel' in CSS
    )
    assert "max-width: 5.5rem" in CSS


def test_friendly_pro_copy_in_studio_template() -> None:
    assert "Look saved · step {rev}" in STUDIO
    assert "Creative keeps Looks simple" in STUDIO
    assert "Managed color, scopes, HSL, and wheels" in STUDIO
