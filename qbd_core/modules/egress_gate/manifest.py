"""Load the manifest. Anything unreadable or inconsistent yields no manifest (blocks egress)."""

from __future__ import annotations

from pathlib import Path

from pydantic import ValidationError

from qbd_core.modules.egress_gate.models import FingerprintShard, Manifest
from qbd_core.shared.contracts import Classification

# Files the fingerprint run keeps beside the shards; they are not shards.
_NOT_SHARDS = frozenset({"progress.json", "fingerprints.json"})


def try_load_manifest(path: str | Path) -> Manifest | None:
    try:
        manifest = Manifest.model_validate_json(Path(path).read_text(encoding="utf-8"))
    except (OSError, UnicodeDecodeError, ValidationError, ValueError):
        return None
    ids = [e.file_id for e in manifest.entries]
    if len(ids) != len(set(ids)):
        return None
    return manifest


def try_load_manifest_with_shards(
    manifest_path: str | Path,
    shard_dir: str | Path,
    allow_missing: frozenset[str] = frozenset(),
) -> Manifest | None:
    """The base manifest with each file's shingles read from `<file_id>.json` in `shard_dir`.

    Returns `None`, which blocks every remote send, when the base manifest is unreadable or salted
    (shards carry no salt), when the folder is unreadable, when a shard is malformed, empty, names
    another file or class, or has no entry in the manifest, or when a file that is not class A has
    no shard and is not listed in `allow_missing`. A listed file stays restricted but contributes
    no hashes, so text copied from it is not caught.
    """
    base = try_load_manifest(manifest_path)
    if base is None or base.salt:
        return None
    try:
        found = {
            p.stem: p
            for p in Path(shard_dir).iterdir()
            if p.suffix == ".json" and p.name not in _NOT_SHARDS
        }
    except OSError:
        return None
    ids = {e.file_id for e in base.entries}
    if not allow_missing <= ids or not found.keys() <= ids:
        return None
    entries = []
    for entry in base.entries:
        path = found.get(entry.file_id)
        if path is None:
            if entry.classification is not Classification.A and entry.file_id not in allow_missing:
                return None
            entries.append(entry)
            continue
        try:
            shard = FingerprintShard.model_validate_json(path.read_text(encoding="utf-8"))
        except (OSError, UnicodeDecodeError, ValidationError, ValueError):
            return None
        if shard.file_id != entry.file_id or shard.classification is not entry.classification:
            return None
        entries.append(entry.model_copy(update={"shingles": shard.shingles}))
    return Manifest(entries=tuple(entries), salt=base.salt)
