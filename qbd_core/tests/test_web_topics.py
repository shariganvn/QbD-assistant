"""One row per topic; builds of the same intake are versions and never overwrite each other."""

from __future__ import annotations

import hashlib

from qbd_core.tests.web_api_helpers import build, get


def topics(server):
    status, data = get(server, "/api/topics")
    assert status == 200
    return data


def hashes(folder):
    return {p: hashlib.sha256(p.read_bytes()).hexdigest() for p in folder.rglob("*") if p.is_file()}


def test_builds_of_one_intake_are_versions_newest_first(server):
    first = build(server, name="Tên một")
    before = hashes(server[1].workdir / first)
    second = build(server, name="Tên khác")
    [topic] = topics(server)["topics"]
    assert [(v["runId"], v["no"]) for v in topic["versions"]] == [(second, 2), (first, 1)]
    assert topic["name"] == "Tên khác"
    assert hashes(server[1].workdir / first) == before


def test_another_form_or_market_is_another_topic(server):
    build(server)
    build(server, market="eu")
    build(server, form="Viên nang cứng")
    assert len(topics(server)["topics"]) == 3


def test_a_failed_or_unfinished_run_is_shown_and_is_not_a_version(server):
    good = build(server)
    before = hashes(server[1].workdir / good)
    server[1].args.documents = str(server[1].workdir / "missing.json")
    failed = build(server)
    unfinished = build(server)
    (server[1].workdir / unfinished / "run.json").unlink()
    broken = server[1].workdir / "20250101T000000"
    broken.mkdir()
    data = topics(server)
    [topic] = data["topics"]
    assert [v["runId"] for v in topic["versions"]] == [good]
    assert {f["runId"] for f in topic["failures"]} == {failed, unfinished}
    assert all(f["message"] for f in topic["failures"])
    assert [b["runId"] for b in data["broken"]] == ["20250101T000000"]
    assert hashes(server[1].workdir / good) == before


def test_a_finished_run_with_an_unreadable_draft_is_not_a_version(server):
    run_id = build(server)
    (server[1].workdir / run_id / "draft.json").write_text("{", encoding="utf-8")
    [topic] = topics(server)["topics"]
    assert topic["versions"] == []
    assert [f["runId"] for f in topic["failures"]] == [run_id]
