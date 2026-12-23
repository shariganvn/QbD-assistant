"""The reading view holds every section of draft.json once, with its true status."""

from __future__ import annotations

import json
from pathlib import Path

import pytest

from qbd_core.tests.web_api_helpers import build, get, sign

UI = Path(__file__).resolve().parents[2] / "tools" / "qbd-web"


def draft_of(server, run_id):
    return server[1].workdir / run_id / "draft.json"


def view(server, run_id):
    return get(server, f"/api/runs/{run_id}")


def test_every_section_appears_once_with_its_status(server):
    run_id = build(server)
    draft = json.loads(draft_of(server, run_id).read_text(encoding="utf-8"))
    status, data = view(server, run_id)
    assert status == 200
    assert [(s["id"], s["status"]) for s in data["sections"]] == [
        (s["id"], s["status"]) for s in draft["sections"]
    ]
    assert all(s["title"] for s in data["sections"])
    assert [o["id"] for o in data["outline"] if not o["container"]] == [
        s["id"] for s in data["sections"]
    ]


def test_a_gap_never_carries_content(server):
    run_id = build(server)
    path = draft_of(server, run_id)
    draft = json.loads(path.read_text(encoding="utf-8"))
    gap = next(s for s in draft["sections"] if s["status"] == "gap")
    gap["blocks"] = [{"type": "paragraph", "text": "không được hiện"}]
    path.write_text(json.dumps(draft, ensure_ascii=False), encoding="utf-8")
    shown = next(s for s in view(server, run_id)[1]["sections"] if s["id"] == gap["id"])
    assert shown["blocks"] == [] and shown["gapReason"]


def test_markup_in_a_document_travels_as_data(server):
    run_id = build(server)
    path = draft_of(server, run_id)
    draft = json.loads(path.read_text(encoding="utf-8"))
    text = "<script>alert(1)</script>"
    covered = next(s for s in draft["sections"] if s["status"] == "covered")
    covered["blocks"] = [{"type": "paragraph", "text": text}]
    path.write_text(json.dumps(draft, ensure_ascii=False), encoding="utf-8")
    shown = next(s for s in view(server, run_id)[1]["sections"] if s["id"] == covered["id"])
    assert shown["blocks"][0]["text"] == text
    assert not any(
        "dangerouslySetInnerHTML" in p.read_text(encoding="utf-8")
        for p in (UI / "src").rglob("*.tsx")
    )
    assert (UI / "src" / "App.tsx").is_file()


def test_a_missing_or_unreadable_draft_is_an_error(server):
    run_id = build(server)
    draft_of(server, run_id).write_text("{", encoding="utf-8")
    status, data = view(server, run_id)
    assert status == 409 and data["error"]
    draft_of(server, run_id).unlink()
    assert view(server, run_id)[0] == 409
    assert view(server, "20250101T000000")[0] == 404


def test_text_is_labelled_machine_written_only_when_a_provider_could_write_it(server):
    run_id = build(server)
    assert not any(s["ai"] for s in view(server, run_id)[1]["sections"])
    path = server[1].workdir / run_id / "project.json"
    project = json.loads(path.read_text(encoding="utf-8"))
    del project["provider"]
    path.write_text(json.dumps(project), encoding="utf-8")
    sections = view(server, run_id)[1]["sections"]
    assert all(s["ai"] == (s["status"] == "covered" and s["id"] != "P.2.2.1.2.2") for s in sections)


def test_a_covered_section_with_an_open_marker_is_flagged(server):
    run_id = build(server)
    by_id = {s["id"]: s for s in view(server, run_id)[1]["sections"]}
    # The CQA section always asks for the criticality argument of each confirmed attribute.
    assert by_id["P.2.2.1.2.2"]["status"] == "covered"
    assert by_id["P.2.2.1.2.2"]["partial"] is True


def spoil_quality(folder):
    (folder / "draft.quality.json").write_text("{", encoding="utf-8")


def spoil_html(folder):
    next((folder / "html").glob("*.html")).unlink()


def spoil_block(folder):
    path = folder / "draft.json"
    draft = json.loads(path.read_text(encoding="utf-8"))
    section = next(s for s in draft["sections"] if s["status"] == "covered")
    section["blocks"] = [{"type": "table"}]
    path.write_text(json.dumps(draft), encoding="utf-8")


def spoil_empty(folder):
    path = folder / "draft.json"
    draft = json.loads(path.read_text(encoding="utf-8"))
    del next(s for s in draft["sections"] if s["status"] == "covered")["blocks"]
    path.write_text(json.dumps(draft), encoding="utf-8")


@pytest.mark.parametrize("spoil", [spoil_quality, spoil_html, spoil_block, spoil_empty])
def test_a_damaged_build_is_an_error_not_a_version_and_not_signable(server, spoil):
    run_id = build(server)
    seen = view(server, run_id)[1]["hashes"]
    folder = server[1].workdir / run_id
    spoil(folder)
    assert view(server, run_id)[0] == 409
    [topic] = get(server, "/api/topics")[1]["topics"]
    assert topic["versions"] == []
    assert sign(server, run_id, seen=seen)[0] == 409
    assert not list(folder.glob("a13-record-*"))


def test_an_open_marker_counts_in_the_totals(server):
    run_id = build(server)
    [topic] = get(server, "/api/topics")[1]["topics"]
    assert topic["versions"][0]["runId"] == run_id
    assert topic["versions"][0]["state"]["P.2.2.1.2.2"] == "partial"


def test_a_build_without_a_record_is_not_called_failed(server):
    run_id = build(server)
    (server[1].workdir / run_id / "run.json").unlink()
    [failure] = get(server, "/api/topics")[1]["topics"][0]["failures"]
    assert failure["finished"] is False and "đang chạy" in failure["message"]
