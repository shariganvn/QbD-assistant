"""Manifest assembled from a base manifest plus one fingerprint shard per restricted file.

Synthetic ids and text only. A restricted file without a usable shard must block every remote send.
"""

import json

import pytest

from qbd_core.modules.egress_gate.api import (
    Destination,
    Payload,
    PayloadPart,
    check_egress,
    shingles,
    try_load_manifest_with_shards,
)

RESTRICTED_B = "alpha bravo charlie delta echo foxtrot golf hotel india juliet kilo lima"
RESTRICTED_C = "one two three four five six seven eight nine ten eleven twelve"
CLEAN = "a sentence about nothing restricted that shares no long run of words with any shard"


def entry(file_id, classification, **extra):
    return {"file_id": file_id, "classification": classification, **extra}


def write(path, value):
    path.write_text(json.dumps(value), encoding="utf-8")


def shard(file_id, classification, text):
    return {
        "file_id": file_id,
        "classification": classification,
        "shingles": sorted(shingles(text)),
    }


@pytest.fixture
def kit(tmp_path):
    """A base manifest with one approved A, one B and one C, and a shard folder holding B and C."""
    shards = tmp_path / "shards"
    shards.mkdir()
    manifest = tmp_path / "manifest.json"
    write(
        manifest,
        {
            "entries": [
                entry("A-OK", "A", approved_by="head", approved_on="2026-11-01"),
                entry("B-1", "B"),
                entry("C-1", "C"),
            ]
        },
    )
    write(shards / "B-1.json", shard("B-1", "B", RESTRICTED_B))
    write(shards / "C-1.json", shard("C-1", "C", RESTRICTED_C))
    return manifest, shards


def remote(manifest, text, kind="intake"):
    part = PayloadPart(kind=kind, text=text)
    return check_egress(Payload(parts=(part,)), Destination.REMOTE, manifest)


def test_shards_fill_the_restricted_entries_and_block_pasted_text(kit):
    manifest = try_load_manifest_with_shards(*kit)
    assert manifest is not None
    by_id = {e.file_id: e for e in manifest.entries}
    assert by_id["A-OK"].shingles == frozenset()
    assert by_id["B-1"].shingles == shingles(RESTRICTED_B)
    assert by_id["C-1"].shingles == shingles(RESTRICTED_C)
    assert by_id["A-OK"].approved_by == "head"
    for text in (RESTRICTED_B, RESTRICTED_C):
        decision = remote(manifest, text)
        assert not decision.allowed
        assert [r.code for r in decision.reasons] == ["E_RESTRICTED_TEXT"]
    assert remote(manifest, CLEAN).allowed


def test_two_loads_give_equal_manifests(kit):
    assert try_load_manifest_with_shards(*kit) == try_load_manifest_with_shards(*kit)


def test_reserved_output_files_in_the_folder_are_ignored(kit):
    _, shards = kit
    write(shards / "progress.json", {"anything": 1})
    (shards / "report.txt").write_text("counts only", encoding="utf-8")
    assert try_load_manifest_with_shards(*kit) is not None


def test_missing_manifest_or_folder_yields_none(kit, tmp_path):
    manifest, shards = kit
    assert try_load_manifest_with_shards(tmp_path / "absent.json", shards) is None
    assert try_load_manifest_with_shards(manifest, tmp_path / "absent-dir") is None
    assert try_load_manifest_with_shards(manifest, manifest) is None


def test_restricted_entry_without_shard_yields_none(kit):
    manifest, shards = kit
    (shards / "C-1.json").unlink()
    assert try_load_manifest_with_shards(manifest, shards) is None


def test_listed_missing_entry_is_allowed_and_stays_restricted(kit):
    manifest, shards = kit
    (shards / "C-1.json").unlink()
    loaded = try_load_manifest_with_shards(manifest, shards, allow_missing=frozenset({"C-1"}))
    assert loaded is not None
    assert loaded.get("C-1").shingles == frozenset()
    source = PayloadPart(kind="evidence", text="x", source_ids=("C-1",))
    decision = check_egress(Payload(parts=(source,)), Destination.REMOTE, loaded)
    assert [r.code for r in decision.reasons] == ["E_SOURCE_RESTRICTED"]


def test_allow_missing_naming_an_unknown_id_yields_none(kit):
    assert try_load_manifest_with_shards(*kit, allow_missing=frozenset({"NOT-THERE"})) is None


@pytest.mark.parametrize(
    "content",
    [
        "not json",
        '{"file_id": "B-1"}',
        '{"file_id": "B-1", "classification": "B", "shingles": []}',
        '{"file_id": "B-1", "classification": "B", "shingles": ["x"], "salt": "s"}',
        '{"file_id": "B-1", "classification": "B", "shingles": [1]}',
    ],
)
def test_unreadable_or_empty_shard_yields_none(kit, content):
    _, shards = kit
    (shards / "B-1.json").write_text(content, encoding="utf-8")
    assert try_load_manifest_with_shards(*kit) is None


def test_shard_naming_another_file_yields_none(kit):
    _, shards = kit
    write(shards / "B-1.json", shard("C-1", "B", RESTRICTED_B))
    assert try_load_manifest_with_shards(*kit) is None


def test_shard_with_another_class_yields_none(kit):
    _, shards = kit
    write(shards / "B-1.json", shard("B-1", "C", RESTRICTED_B))
    assert try_load_manifest_with_shards(*kit) is None


def test_shard_for_a_file_outside_the_manifest_yields_none(kit):
    _, shards = kit
    write(shards / "STRAY.json", shard("STRAY", "B", RESTRICTED_B))
    assert try_load_manifest_with_shards(*kit) is None


def test_salted_manifest_yields_none_because_shards_carry_no_salt(kit, tmp_path):
    manifest, shards = kit
    salted = tmp_path / "salted.json"
    write(
        salted,
        {"entries": [entry("B-1", "B"), entry("C-1", "C")], "salt": "k"},
    )
    assert try_load_manifest_with_shards(salted, shards) is None


def test_unreadable_base_manifest_yields_none(kit, tmp_path):
    _, shards = kit
    bad = tmp_path / "bad.json"
    bad.write_text("{", encoding="utf-8")
    assert try_load_manifest_with_shards(bad, shards) is None


def test_unclassified_entry_without_shard_yields_none(kit, tmp_path):
    _, shards = kit
    path = tmp_path / "unknown.json"
    write(path, {"entries": [entry("U-1", "?"), entry("B-1", "B"), entry("C-1", "C")]})
    assert try_load_manifest_with_shards(path, shards) is None
