"""Every section says what to supply and who supplies it; unapproved guidance says so."""

from __future__ import annotations

import pytest

from qbd_core import webdata
from qbd_core.modules.dossier_drafting.api import leaf_sections, load_outline, section_guidance
from qbd_core.tests.web_api_helpers import build, get

IDS = [s["id"] for s in leaf_sections(load_outline())]


def test_the_file_covers_the_outline_exactly():
    guidance = section_guidance()
    assert sorted(guidance) == sorted(IDS)
    assert all(g["supply"].strip() and g["department"].strip() for g in guidance.values())


@pytest.mark.parametrize(
    "entry, confirmed",
    [
        ({"approved_by": "B", "approved_on": "2026-12-23"}, True),
        ({"approved_by": "B", "approved_on": ""}, False),
        ({"approved_by": "", "approved_on": "2026-12-23"}, False),
        ({"approved_by": "B", "approved_on": "hôm qua"}, False),
        ({}, False),
    ],
)
def test_approval_needs_a_name_and_a_date(entry, confirmed):
    shown = webdata.guidance_view({"supply": "x", "department": "y", **entry})
    assert shown["confirmed"] is confirmed


def test_each_section_shows_its_guidance(server):
    run_id = build(server)
    sections = get(server, f"/api/runs/{run_id}")[1]["sections"]
    assert [s["id"] for s in sections] == IDS
    assert all(s["title"] and s["guidance"]["supply"] for s in sections)
    assert not any(s["guidance"]["confirmed"] for s in sections)
