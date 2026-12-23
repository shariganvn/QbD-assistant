"""Motion stays short, can be switched off, and the page is never blank without scripting."""

from __future__ import annotations

import re
from pathlib import Path

UI = Path(__file__).resolve().parents[2] / "tools" / "qbd-web"


def read(*parts):
    return UI.joinpath(*parts).read_text(encoding="utf-8")


def test_motion_is_in_range_and_can_be_switched_off():
    css = read("src", "app.css")
    assert 150 <= int(re.search(r"--motion:\s*(\d+)ms", css).group(1)) <= 250
    block = css.split("prefers-reduced-motion: reduce", 1)[1]
    assert "animation: none" in block and "transition: none" in block
    assert "respectReducedMotion: true" in read("src", "main.tsx")


def test_without_scripting_the_page_says_so():
    assert "<noscript>Trang này cần bật JavaScript.</noscript>" in read("index.html")


def test_the_sources_reach_only_this_server():
    for path in [UI / "index.html", *(UI / "src").rglob("*.*")]:
        assert not re.search(r"https?:|['\"(]//\w|@import\s+url|WebSocket|sendBeacon", read(path))
