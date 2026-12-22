"""The click-through mock-up loads nothing from the network and says its data is made up."""

import re
from pathlib import Path

HERE = Path(__file__).parent
SOURCES = [HERE / "index.html", *sorted((HERE / "src").rglob("*.*"))]
EXTERNAL = re.compile(
    r"https?:|['\"(]//\w|@import\s+url|\bfetch\(|XMLHttpRequest|WebSocket|sendBeacon"
)
SCREENS = ("Topics", "NewTopic", "Topic", "System")


def read(path):
    return path.read_text(encoding="utf-8")


def test_our_sources_reach_nothing_outside():
    assert len(SOURCES) > 5
    for path in SOURCES:
        assert not EXTERNAL.search(read(path)), path.name


def test_the_page_forbids_network_requests():
    page = read(HERE / "index.html")
    assert "default-src 'none'" in page
    assert "connect-src" not in page


def test_every_screen_says_the_data_is_made_up():
    shared = read(HERE / "src" / "ui.tsx")
    head = shared.split("function PageHead", 1)[1].split("export function", 1)[0]
    assert "<FakeData />" in head
    assert "Dữ liệu giả" in shared
    for name in SCREENS:
        assert "<PageHead" in read(HERE / "src" / "screens" / f"{name}.tsx"), name


def test_motion_stays_in_range_and_can_be_switched_off():
    css = read(HERE / "src" / "app.css")
    assert 150 <= int(re.search(r"--motion:\s*(\d+)ms", css).group(1)) <= 250
    assert "prefers-reduced-motion: reduce" in css


def test_the_review_record_is_there_to_sign():
    assert "Người dùng thật" in read(HERE / "duyet.md")
