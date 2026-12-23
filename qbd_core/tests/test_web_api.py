"""The JSON API keeps the sign-in, role and request checks; built files are served as they are."""

from __future__ import annotations

import pytest

from qbd_core import webapp
from qbd_core.tests.web_api_helpers import build, call, get, inputs, post, sign, signed

READS = ["/api/topics", "/api/options", "/api/system", "/api/runs/20260101T000000"]


@pytest.mark.parametrize("path", READS)
def test_reading_needs_a_sign_in(server, path):
    assert get(server, path, user=None)[0] == 401


@pytest.mark.parametrize("path", ["/api/session", "/api/topics", "/app/"])
def test_a_foreign_host_is_refused(server, path):
    assert call(server, "GET", path, host="evil.example")[0] == 403


def test_the_session_call_gives_the_token_and_who_is_signed_in(server):
    assert get(server, "/api/session", user=None)[1]["user"] is None
    status, data = get(server, "/api/session", user="head")
    assert status == 200
    assert data["token"] == server[1].token
    assert data["user"]["role"] == "head"
    assert "chưa FD duyệt" in data["label"]


@pytest.mark.parametrize("path", ["/api/login", "/api/propose", "/api/run"])
def test_every_post_needs_the_token(server, path):
    assert call(server, "POST", path, inputs(), token=False)[0] == 403
    assert list(server[1].workdir.glob("*")) == []


def test_posts_need_a_sign_in(server):
    assert post(server, "/api/run", signed(), user=None)[0] == 401


def test_login_and_logout(server):
    good = {"name": "Nguyễn Văn A", "password": "correct horse"}
    status, headers, _ = call(server, "POST", "/api/login", good, user=None)
    assert status == 200
    assert "HttpOnly" in dict(headers)["Set-Cookie"]
    assert "SameSite=Strict" in dict(headers)["Set-Cookie"]
    status, data = post(server, "/api/login", {**good, "password": "no"}, user=None)
    assert status == 401 and data["error"]
    assert call(server, "POST", "/api/logout", {})[0] == 200
    assert get(server, "/api/topics")[0] == 401


def test_proposing_lists_candidates_and_refuses_bad_input(server):
    status, data = post(server, "/api/propose", inputs())
    assert status == 200 and data["candidates"]
    status, data = post(server, "/api/propose", inputs(substances=()))
    assert status == 400 and data["error"].startswith("Từ chối")


def test_only_the_head_signs_through_the_api(server):
    run_id = build(server)
    assert sign(server, run_id, user="researcher")[0] == 403
    status, data = sign(server, run_id)
    assert status == 200
    assert data["a13"]["matches"] is True
    assert sign(server, run_id)[0] == 422


@pytest.mark.parametrize("name", ["draft.json", "draft.quality.json"])
def test_bytes_changed_since_they_were_shown_are_not_signed(server, name):
    run_id = build(server)
    seen = get(server, f"/api/runs/{run_id}")[1]["hashes"]
    path = server[1].workdir / run_id / name
    path.write_bytes(path.read_bytes() + b"\n")
    status, data = sign(server, run_id, seen=seen)
    assert status == 409 and data["error"]
    assert not list(path.parent.glob("a13-record-*"))


def test_a_signature_without_the_shown_hashes_is_refused(server):
    run_id = build(server)
    assert sign(server, run_id, seen={})[0] == 409


@pytest.mark.parametrize("path", ["/api/run", "/api/runs/20260101T000000/a13"])
def test_a_page_showing_another_person_cannot_act(server, path):
    fields = {**signed(), "as": "Lê Thọ Tiển"}
    status, data = post(server, path, fields)
    assert status == 409 and data["error"]
    assert list(server[1].workdir.glob("*")) == []


@pytest.fixture
def ui(server, tmp_path):
    root = tmp_path / "webui"
    (root / "assets").mkdir(parents=True)
    (root / "index.html").write_text("<!doctype html><title>x</title>", encoding="utf-8")
    (root / "assets" / "app.js").write_text("1", encoding="utf-8")
    (tmp_path / "secret.txt").write_text("no", encoding="utf-8")
    server[1].ui = webapp.load_ui(root)
    return server


def test_built_files_are_served_with_a_strict_policy(ui):
    status, headers, _ = call(ui, "GET", "/app/", user=None)
    policy = dict(headers)["Content-Security-Policy"]
    assert status == 200
    assert "default-src 'none'" in policy and "script-src 'self';" in policy
    assert "connect-src 'self'" in policy and "http" not in policy
    status, headers, _ = call(ui, "GET", "/app/assets/app.js", user=None)
    assert status == 200 and dict(headers)["Content-Type"].startswith("text/javascript")


@pytest.mark.parametrize(
    "path", ["/app/../secret.txt", "/app/%2e%2e/secret.txt", "/app/assets/../../secret.txt"]
)
def test_nothing_outside_the_built_folder_is_served(ui, path):
    assert call(ui, "GET", path)[0] == 404


def test_without_a_build_the_page_says_so(server):
    server[1].ui = webapp.load_ui(server[1].workdir / "none")
    status, _, body = call(server, "GET", "/app/")
    assert status == 404 and "npm run build" in body.decode()
