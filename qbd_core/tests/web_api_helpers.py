"""Calls to the JSON API of the local web page, on the `server` fixture."""

from __future__ import annotations

import json

from qbd_core.tests.test_webapp import call, inputs, signed

__all__ = ["call", "inputs", "signed", "get", "post", "build", "sign"]

NAMES = {"researcher": "Nguyễn Văn A", "head": "Lê Thọ Tiển"}


def get(server, path, **kwargs):
    status, headers, body = call(server, "GET", path, **kwargs)
    return status, json.loads(body) if "json" in dict(headers).get("Content-Type", "") else None


def post(server, path, fields, **kwargs):
    who = NAMES.get(kwargs.get("user", "researcher"))
    if who:
        fields = {"as": who, **fields}
    status, headers, body = call(server, "POST", path, fields, **kwargs)
    return status, json.loads(body) if "json" in dict(headers).get("Content-Type", "") else None


def build(server, **extra) -> str:
    status, data = post(server, "/api/run", signed(**extra))
    assert status == 200, data
    return data["runId"]


def sign(server, run_id, note="", user="head", seen=None):
    """Signs what the reading view shows now, unless `seen` says what was on screen."""
    if seen is None:
        seen = get(server, f"/api/runs/{run_id}")[1]["hashes"]
    return post(server, f"/api/runs/{run_id}/a13", {"note": note, **seen}, user=user)
