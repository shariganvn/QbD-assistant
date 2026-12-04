"""`run` and `doctor` can take a folder of per-file fingerprint shards beside the Kho manifest.

Synthetic ids and text only. Without the folder nothing changes; with it, a restricted file that has
no usable shard blocks every send and `doctor` says so.
"""

import argparse
import json
from types import SimpleNamespace

import pytest

from qbd_core import doctor, main, run
from qbd_core.modules.egress_gate.api import Destination, PayloadPart, shingles
from qbd_core.modules.provider_access import api as provider_api

RESTRICTED = "alpha bravo charlie delta echo foxtrot golf hotel india juliet kilo lima"
HASH = sorted(shingles(RESTRICTED))[0]


@pytest.fixture
def kit(tmp_path):
    manifest = tmp_path / "manifest.json"
    manifest.write_text(
        json.dumps(
            {
                "entries": [
                    {
                        "file_id": "SYN-A",
                        "classification": "A",
                        "approved_by": "X",
                        "approved_on": "2026-10-23",
                    },
                    {"file_id": "SYN-B", "classification": "B"},
                ]
            }
        ),
        encoding="utf-8",
    )
    shards = tmp_path / "shards"
    shards.mkdir()
    (shards / "SYN-B.json").write_text(
        json.dumps(
            {"file_id": "SYN-B", "classification": "B", "shingles": sorted(shingles(RESTRICTED))}
        ),
        encoding="utf-8",
    )
    return str(manifest), str(shards)


def check(capsys, *argv):
    code = main.main(["doctor", *argv])
    captured = capsys.readouterr()
    return code, captured.out, captured.err


def test_load_send_manifest_without_a_folder_is_the_plain_manifest(kit):
    manifest, _ = kit
    loaded = run.load_send_manifest(manifest, None, ())
    assert loaded is not None and loaded.get("SYN-B").shingles == frozenset()


def test_load_send_manifest_with_a_folder_carries_the_hashes(kit):
    loaded = run.load_send_manifest(*kit, ())
    assert loaded.get("SYN-B").shingles == shingles(RESTRICTED)


def test_load_send_manifest_gives_none_for_no_path_or_a_bad_folder(kit, tmp_path):
    manifest, _ = kit
    assert run.load_send_manifest(None, None, ()) is None
    assert run.load_send_manifest(manifest, str(tmp_path / "absent"), ()) is None


def test_listed_missing_file_is_accepted(kit, tmp_path):
    manifest, _ = kit
    empty = tmp_path / "empty"
    empty.mkdir()
    assert run.load_send_manifest(manifest, str(empty), ()) is None
    assert run.load_send_manifest(manifest, str(empty), ("SYN-B",)) is not None


def test_doctor_with_complete_shards_is_ok(kit, capsys):
    manifest, shards = kit
    code, out, _ = check(capsys, "--manifest", manifest, "--fingerprints-dir", shards)
    assert code == 0
    assert "[ok] fingerprints: 1 of 1 restricted entries have fingerprints" in out
    assert HASH not in out and "SYN-B.json" not in out


def test_doctor_fails_when_a_restricted_file_has_no_shard(kit, tmp_path, capsys):
    manifest, _ = kit
    empty = tmp_path / "empty"
    empty.mkdir()
    code, out, err = check(capsys, "--manifest", manifest, "--fingerprints-dir", str(empty))
    assert code == doctor.EXIT_DOCTOR
    assert "[FAIL] manifest" in out and "problem" in err


def test_doctor_accepts_a_listed_missing_file(kit, tmp_path, capsys):
    manifest, _ = kit
    empty = tmp_path / "empty"
    empty.mkdir()
    code, out, _ = check(
        capsys,
        "--manifest", manifest,
        "--fingerprints-dir", str(empty),
        "--allow-missing-fingerprint", "SYN-B",
    )  # fmt: skip
    assert code == 0
    assert "[ok] fingerprints: 0 of 1 restricted entries have fingerprints" in out


def test_doctor_warns_when_no_folder_is_given_and_restricted_files_lack_hashes(kit, capsys):
    manifest, _ = kit
    code, out, _ = check(capsys, "--manifest", manifest)
    assert code == 0
    assert "[warn] fingerprints: 1 of 1 restricted entries have no fingerprints" in out


def test_doctor_does_not_warn_when_the_manifest_has_inline_hashes(kit, tmp_path, capsys):
    manifest, _ = kit
    data = json.loads(open(manifest, encoding="utf-8").read())
    data["entries"][1]["shingles"] = sorted(shingles(RESTRICTED))
    inline = tmp_path / "inline.json"
    inline.write_text(json.dumps(data), encoding="utf-8")
    out = check(capsys, "--manifest", str(inline))[1]
    assert "[warn]" not in out


def test_recorded_provider_gateway_holds_back_restricted_text_with_the_folder(kit, monkeypatch):
    manifest, shards = kit
    monkeypatch.setattr(
        run.RecordedProvider,
        "from_file",
        classmethod(lambda cls, path, destination: SimpleNamespace(destination=destination)),
    )
    args = argparse.Namespace(
        provider=None,
        provider_recording="recording.json",
        model="m",
        manifest=manifest,
        fingerprints_dir=shards,
        allow_missing_fingerprint=None,
        provider_destination=Destination.REMOTE.value,
    )
    setup = run._llm(args)
    part = PayloadPart(kind="intake", text=RESTRICTED)
    assert setup.gateway.split_allowed((part,)) == ((), (part,))
    args.fingerprints_dir = None
    plain = run._llm(args)
    assert plain.gateway.split_allowed((part,)) == ((part,), ())


def enable(monkeypatch):
    base = provider_api.load_config()
    monkeypatch.setattr(
        run, "load_config", lambda name: type(base)(**{**base.__dict__, "enabled": True})
    )


def test_provider_problem_names_the_folder_when_shards_are_unusable(kit, tmp_path, monkeypatch):
    manifest, _ = kit
    enable(monkeypatch)
    monkeypatch.setenv("ANTHROPIC_API_KEY", "k")
    problems = run.provider_problems(
        "anthropic",
        "claude-sonnet-5-5",
        manifest,
        {"ANTHROPIC_API_KEY": "k"},
        fingerprints_dir=str(tmp_path / "absent"),
    )
    assert any("--fingerprints-dir" in p for p in problems)
