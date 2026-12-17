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


def test_pro_scopes_dock_beside_preview() -> None:
    assert 'id="studio-preview-scopes"' in STUDIO
    assert "studio-preview-desk" in STUDIO
    assert STUDIO.count('id="inspector-image-section-scopes"') == 1
    assert "studio-preview-scopes" in CSS
    assert ".studio-preview-desk" in CSS
    assert "@media (max-width: 1280px)" in CSS
    assert "@media (max-width: 1100px)" in CSS
    # Compact overrides must come after the default nested dock rules.
    kinds_base = CSS.index(".studio-preview-scopes .studio-scopes-kinds")
    kinds_row = CSS.index(
        ".studio-preview-scopes .studio-scopes-kinds {\n    flex-direction: row;"
    )
    assert kinds_base < kinds_row
    assert "aspect-ratio: 16 / 9" in CSS
    # Scopes live beside the picture, not in the inspector accordion list.
    assert "inspector-image-section-profile" in STUDIO
    profile_at = STUDIO.index('id="inspector-image-section-profile"')
    scopes_at = STUDIO.index('id="inspector-image-section-scopes"')
    assert scopes_at < profile_at


def test_pro_compact_wheels() -> None:
    assert 'data-image-mode="pro"] .studio-color-wheel' in CSS
    assert "max-width: 5.5rem" in CSS


def test_atmosphere_look_chips() -> None:
    assert 'data-quick-look-chip="golden_hour"' in CSS
    assert ".studio-clip[data-quick-look]" in CSS
    assert "aspect-ratio: 4 / 3" in CSS


def test_friendly_pro_copy_in_studio_template() -> None:
    assert "Look saved · step {rev}" in STUDIO
    assert "Creative keeps Looks simple" in STUDIO
    assert "Managed color, scopes, HSL, and wheels" in STUDIO
