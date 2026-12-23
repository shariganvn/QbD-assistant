"""What the web page reads from the run folders. Nothing here writes or changes a file."""

from __future__ import annotations

import hashlib
import json
import re
from dataclasses import dataclass
from datetime import date
from pathlib import Path
from typing import Any

from qbd_core import run
from qbd_core.modules.dossier_drafting.api import (
    CQA_SECTION,
    load_outline,
    section_guidance,
)
from qbd_core.modules.rendering.api import DEFAULT_NAME
from qbd_core.shared.markers import MARKER

RUN_ID = re.compile(r"^\d{8}T\d{6}(-\d{1,3})?$")
A13_FILE = re.compile(r"^a13-record-(\d+)\.json$")


def load_json(path: Path) -> dict | None:
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None
    return data if isinstance(data, dict) else None


def sha256(path: Path) -> str | None:
    try:
        return hashlib.sha256(path.read_bytes()).hexdigest()
    except OSError:
        return None


def fingerprints(folder: Path) -> dict[str, str | None]:
    return {
        "draft_sha256": sha256(folder / "draft.json"),
        "quality_sha256": sha256(folder / "draft.quality.json"),
        "html_sha256": sha256(folder / "html" / DEFAULT_NAME),
    }


def a13_records(folder: Path) -> list[tuple[int, dict]]:
    found = []
    for path in folder.glob("a13-record-*.json"):
        match = A13_FILE.match(path.name)
        record = load_json(path) if match else None
        if match and record is not None:
            found.append((int(match.group(1)), record))
    return sorted(found, key=lambda item: item[0])


def guidance_view(entry: dict[str, str]) -> dict[str, Any]:
    """Guidance counts as confirmed only with both a name and a real date."""
    who = str(entry.get("approved_by", "")).strip()
    when = str(entry.get("approved_on", "")).strip()
    try:
        date.fromisoformat(when)
    except ValueError:
        when = ""
    return {
        "supply": entry.get("supply", ""),
        "department": entry.get("department", ""),
        "confirmed": bool(who and when),
        "approvedBy": who if who and when else "",
    }


def _signature(folder: Path, prints: dict[str, str | None]) -> dict[str, Any]:
    records = a13_records(folder)
    if not records:
        return {"records": 0, "matches": False, "signedBy": "", "signedOn": "", "note": ""}
    last = records[-1][1]
    return {
        "records": len(records),
        "matches": all(last.get(k) == v for k, v in prints.items()),
        "signedBy": str(last.get("signed_by", "")),
        "signedOn": str(last.get("signed_on", "")),
        "note": str(last.get("note", "")),
    }


def _text(value: object) -> bool:
    return isinstance(value, str)


def _texts(value: object) -> bool:
    return isinstance(value, list) and all(map(_text, value))


def _block(block: object) -> bool:
    if not isinstance(block, dict):
        return False
    if block.get("type") in ("paragraph", "heading2", "heading3"):
        return _text(block.get("text"))
    rows = block.get("rows")
    return (
        block.get("type") == "table"
        and _texts(block.get("headers"))
        and isinstance(rows, list)
        and all(map(_texts, rows))
    )


def _section(section: object) -> bool:
    if not isinstance(section, dict) or not _text(section.get("id")):
        return False
    if section.get("status") == "gap":
        return _text(section.get("gapReason"))
    blocks = section.get("blocks")
    return (
        section.get("status") == "covered"
        and isinstance(blocks, list)
        and bool(blocks)
        and all(map(_block, blocks))
    )


@dataclass(frozen=True)
class Build:
    """One build whose files are all readable, with the hashes of exactly the bytes parsed."""

    draft: dict[str, Any]
    checklist: list[dict[str, Any]]
    hashes: dict[str, str]


def read_build(folder: Path) -> Build | None:
    """None when any result file is missing or is not what a build writes."""
    try:
        raw = [
            (folder / name).read_bytes()
            for name in ("draft.json", "draft.quality.json", f"html/{DEFAULT_NAME}")
        ]
        draft, quality = (json.loads(data.decode("utf-8")) for data in raw[:2])
    except (OSError, ValueError):
        return None
    sections = draft.get("sections") if isinstance(draft, dict) else None
    checklist = quality.get("checklist") if isinstance(quality, dict) else None
    if not (isinstance(sections, list) and sections and all(map(_section, sections))):
        return None
    if not (isinstance(draft.get("meta", {}), dict) and isinstance(checklist, list) and checklist):
        return None
    if not all(isinstance(c, dict) and {"no", "text", "status"} <= set(c) for c in checklist):
        return None
    keys = ("draft_sha256", "quality_sha256", "html_sha256")
    return Build(
        draft, checklist, {k: hashlib.sha256(d).hexdigest() for k, d in zip(keys, raw, strict=True)}
    )


def _open_marker(section: dict[str, Any]) -> bool:
    return bool(MARKER.search(json.dumps(section.get("blocks", []), ensure_ascii=False)))


def _state(section: dict[str, Any]) -> str:
    if section["status"] != "covered":
        return "gap"
    return "partial" if _open_marker(section) else "covered"


def _order(run_id: str) -> tuple[str, int]:
    stamp, _, suffix = run_id.partition("-")
    return stamp, int(suffix or 0)


def topics(workdir: Path) -> dict[str, list]:
    """Builds grouped by intake digest. Only a finished, readable build is a version."""
    ids = (
        [p.name for p in workdir.glob("*") if p.is_dir() and RUN_ID.match(p.name)]
        if workdir.is_dir()
        else []
    )
    grouped: dict[str, dict[str, Any]] = {}
    broken = []
    for run_id in sorted(ids, key=_order):
        folder = workdir / run_id
        confirmation = load_json(folder / "cqa-confirmation.json") or {}
        digest = confirmation.get("intake_digest")
        if not isinstance(digest, str) or not digest:
            broken.append({"runId": run_id, "message": "Thư mục lần dựng không đọc được."})
            continue
        topic = grouped.setdefault(
            digest,
            {
                "id": digest,
                "name": "",
                "substances": [],
                "form": "",
                "market": "",
                "versions": [],
                "failures": [],
            },
        )
        record = load_json(folder / "run.json")
        project = load_json(folder / "project.json")
        if project:
            for key in ("name", "substances", "form", "market"):
                topic[key] = project.get(key) or topic[key]
        done = record is not None and record.get("exit") == 0
        build = read_build(folder) if done and project else None
        if build:
            topic["versions"].append(
                {
                    "runId": run_id,
                    "no": len(topic["versions"]) + 1,
                    "createdAt": str(project.get("created_at", "")),
                    "createdBy": str(project.get("created_by", "")),
                    "state": {s["id"]: _state(s) for s in build.draft["sections"]},
                    "signed": _signature(folder, build.hashes)["matches"],
                }
            )
            continue
        if record is None:
            message = "Chưa có kết quả: đang chạy hoặc đã bị ngắt."
        elif record.get("exit") != 0:
            message = str(record.get("message", "")) or "Lần dựng thất bại."
        else:
            message = "Lần dựng thiếu hoặc hỏng file kết quả."
        topic["failures"].append(
            {"runId": run_id, "message": message, "finished": record is not None}
        )
    for topic in grouped.values():
        topic["versions"].reverse()
        topic["failures"].reverse()
    newest = lambda t: max(  # noqa: E731
        _order(x["runId"]) for x in t["versions"] + t["failures"]
    )
    return {"topics": sorted(grouped.values(), key=newest, reverse=True), "broken": broken}


def _title(entry: dict[str, Any], strengths: list[str]) -> str:
    text = entry["headingVi"]
    index = (entry.get("form") or {}).get("strengthIndex")
    if index is not None and "{strength}" in text:
        known = index < len(strengths) and not strengths[index].startswith("[")
        text = text.replace("{strength}", strengths[index] if known else f"thứ {index + 1}")
    return text


def run_view(workdir: Path, run_id: str, role: str) -> tuple[int, dict[str, Any]]:
    """One build for reading. A draft that cannot be read is an error, never an empty success."""
    folder = workdir / run_id
    record = load_json(folder / "run.json")
    if record is None:
        return 404, {"error": "Không tìm thấy lần dựng."}
    build = read_build(folder) if record.get("exit") == 0 else None
    if build is None:
        message = str(record.get("message", "")) if record.get("exit") != 0 else ""
        error = message or "Kết quả lần dựng thiếu hoặc hỏng, không đọc được."
        return 409, {"error": error, "log": record.get("log", "")}
    project = load_json(folder / "project.json") or {}
    meta = build.draft.get("meta") or {}
    outline = load_outline()["sections"]
    entries = {s["id"]: s for s in outline}
    strengths = [str(s) for s in meta.get("strengths", [])]
    guidance = section_guidance()
    # A build whose record does not say it ran without a model is treated as if one wrote in it.
    model_possible = project.get("provider", "unknown") is not None
    sections = []
    for section in build.draft["sections"]:
        sid, status = section["id"], section["status"]
        covered = status == "covered"
        blocks = section.get("blocks", []) if covered else []
        sections.append(
            {
                "id": sid,
                "title": _title(entries[sid], strengths) if sid in entries else sid,
                "status": status,
                "gapReason": "" if covered else str(section.get("gapReason", "")),
                "blocks": blocks,
                "partial": covered and _open_marker(section),
                "ai": covered and model_possible and sid != CQA_SECTION,
                "guidance": guidance_view(guidance.get(sid, {})),
            }
        )
    return 200, {
        "runId": run_id,
        "name": str(project.get("name") or run_id),
        "outline": [
            {
                "id": s["id"],
                "title": _title(s, strengths),
                "container": bool(s.get("container")),
            }
            for s in outline
        ],
        "sections": sections,
        "sources": meta.get("referenceSources", []),
        "checklist": [
            {
                "no": c["no"],
                "text": c["text"],
                "status": c["status"],
                "statusText": run.STATUS_LABEL.get(c["status"], c["status"]),
                "detail": c.get("detail", ""),
            }
            for c in build.checklist
        ],
        "a13": _signature(folder, build.hashes),
        "hashes": build.hashes,
        "canSign": role == "head",
    }
