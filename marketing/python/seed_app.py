"""Start an isolated Orga Drone instance and seed the demo library."""

from __future__ import annotations

import json
import os
import socket
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

from ffmpeg_util import repo_root


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):  # noqa: ANN001
        return None


def free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.bind(("127.0.0.1", 0))
        return int(sock.getsockname()[1])


class AppClient:
    def __init__(self, base: str) -> None:
        self.base = base.rstrip("/")

    def _headers(self, extra: dict[str, str] | None = None) -> dict[str, str]:
        headers = {
            "Origin": self.base,
            "Referer": self.base + "/",
            "Host": self.base.split("://", 1)[1],
        }
        if extra:
            headers.update(extra)
        return headers

    def request(
        self,
        method: str,
        path: str,
        data: bytes | None = None,
        headers: dict[str, str] | None = None,
        timeout: float = 30.0,
    ) -> tuple[int, bytes, dict[str, str]]:
        req = urllib.request.Request(
            self.base + path,
            data=data,
            method=method,
            headers=self._headers(headers),
        )
        opener = urllib.request.build_opener(_NoRedirect)
        try:
            with opener.open(req, timeout=timeout) as response:
                return response.status, response.read(), dict(response.headers)
        except urllib.error.HTTPError as exc:
            return exc.code, exc.read(), dict(exc.headers)

    def json(self, method: str, path: str, payload: dict[str, Any] | None = None) -> Any:
        body = None
        headers = None
        if payload is not None:
            body = json.dumps(payload).encode("utf-8")
            headers = {"Content-Type": "application/json"}
        status, raw, _ = self.request(method, path, data=body, headers=headers, timeout=60.0)
        if status >= 400:
            raise RuntimeError(f"{method} {path} failed: {status} {raw[:400]!r}")
        if not raw:
            return None
        return json.loads(raw.decode("utf-8"))

    def form(self, path: str, fields: dict[str, str]) -> tuple[int, dict[str, str]]:
        body = urllib.parse.urlencode(fields).encode("utf-8")
        status, _, headers = self.request(
            "POST",
            path,
            data=body,
            headers={"Content-Type": "application/x-www-form-urlencoded"},
        )
        return status, headers


def wait_health(client: AppClient, timeout_s: float = 40.0) -> None:
    deadline = time.time() + timeout_s
    last = ""
    while time.time() < deadline:
        try:
            status, raw, _ = client.request("GET", "/health", timeout=2.0)
            if status == 200 and b'"status"' in raw and b"ok" in raw:
                return
            last = raw.decode("utf-8", "replace")
        except OSError as exc:
            last = str(exc)
        time.sleep(0.2)
    raise RuntimeError(f"App did not become healthy: {last}")


def start_app(data_dir: Path, port: int) -> subprocess.Popen[bytes]:
    env = os.environ.copy()
    env["ORGA_DRONE_DATA_DIR"] = str(data_dir)
    env["ORGA_DRONE_BROWSER"] = "1"
    env["ORGA_DRONE_HOST"] = "127.0.0.1"
    env["ORGA_DRONE_PORT"] = str(port)
    env["ORGA_DRONE_LANG"] = "en"
    env["PYTHONUNBUFFERED"] = "1"
    creationflags = 0
    if sys.platform == "win32":
        creationflags = subprocess.CREATE_NEW_PROCESS_GROUP  # type: ignore[attr-defined]
    log_path = data_dir / "uvicorn.log"
    data_dir.mkdir(parents=True, exist_ok=True)
    log_handle = log_path.open("wb")
    proc = subprocess.Popen(
        [
            sys.executable,
            "-m",
            "uvicorn",
            "orga_drone.app:create_app",
            "--factory",
            "--host",
            "127.0.0.1",
            "--port",
            str(port),
            "--log-level",
            "warning",
        ],
        cwd=str(repo_root()),
        env=env,
        stdout=log_handle,
        stderr=subprocess.STDOUT,
        creationflags=creationflags,
    )
    proc._orga_log = log_handle  # type: ignore[attr-defined]
    return proc


def stop_app(proc: subprocess.Popen[bytes]) -> None:
    if proc.poll() is None:
        proc.terminate()
        try:
            proc.wait(timeout=8)
        except subprocess.TimeoutExpired:
            proc.kill()
    log_handle = getattr(proc, "_orga_log", None)
    if log_handle:
        log_handle.close()


def wait_scan(client: AppClient, job_id: str, timeout_s: float = 180.0) -> dict[str, Any]:
    deadline = time.time() + timeout_s
    last: dict[str, Any] | None = None
    while time.time() < deadline:
        payload = client.json("GET", f"/api/scan-jobs/{job_id}")
        last = payload
        if payload.get("state") in {"completed", "failed"}:
            if payload.get("state") != "completed":
                raise RuntimeError(f"Scan failed: {payload}")
            return payload
        time.sleep(0.25)
    raise RuntimeError(f"Scan timed out: {last}")


def seed_library(client: AppClient, library_dir: Path, export_path: Path) -> dict[str, Any]:
    client.request("GET", "/lang/en")
    client.request("GET", "/theme/dark")
    status, headers = client.form(
        "/library/add",
        {"path": str(library_dir), "label": "Demo flights"},
    )
    if status not in {200, 303}:
        raise RuntimeError(f"library/add failed: {status}")
    location = headers.get("Location") or headers.get("location") or ""
    if "scan_job=" not in location:
        raise RuntimeError(f"Scan job missing from redirect: {location}")
    job_id = location.split("scan_job=", 1)[1].split("&", 1)[0]
    scan = wait_scan(client, job_id)
    search = client.json("POST", "/api/search", {"q": "DJI"})
    items = search.get("items") if isinstance(search, dict) else []
    media_ids: list[int] = []
    video_ids: list[int] = []
    for item in items or []:
        if isinstance(item, dict) and isinstance(item.get("id"), int):
            media_ids.append(item["id"])
            if item.get("kind") == "video":
                video_ids.append(item["id"])
    if not media_ids:
        geo = client.json("GET", "/api/geo/media")
        for item in (geo.get("items") if isinstance(geo, dict) else []) or []:
            media_id = item.get("id")
            if isinstance(media_id, int):
                media_ids.append(media_id)
                if item.get("kind") == "video":
                    video_ids.append(media_id)
    if len(media_ids) < 4:
        raise RuntimeError(f"Demo library scan produced too few items: {scan} search={search}")

    status, headers = client.form("/studio/projects", {})
    if status not in {200, 303}:
        raise RuntimeError(f"Studio project create failed: {status}")
    projects = client.json("GET", "/api/studio/projects")
    project_id = None
    if isinstance(projects, dict):
        project_id = projects.get("current_id")
        listing = projects.get("projects") or []
        if not isinstance(project_id, int) and listing:
            project_id = listing[0].get("id")
    if not isinstance(project_id, int):
        raise RuntimeError(f"Studio project id missing: {projects}")

    add_ids = (video_ids[:2] + media_ids[:6])[:6]
    seen: set[int] = set()
    for media_id in add_ids:
        if media_id in seen:
            continue
        seen.add(media_id)
        client.form(f"/media/{media_id}/studio/add", {"return_to": "studio"})

    export_path.parent.mkdir(parents=True, exist_ok=True)
    if export_path.exists():
        export_path.unlink()
    job = client.json(
        "POST",
        "/api/studio/export",
        {
            "height": 1080,
            "output_path": str(export_path),
            "overwrite": True,
            "project_id": project_id,
            "quality": "standard",
        },
    )
    job_id = job["job_id"]
    deadline = time.time() + 240
    export_state: dict[str, Any] = {}
    while time.time() < deadline:
        export_state = client.json("GET", f"/api/studio/export/jobs/{job_id}")
        state = export_state.get("state") or export_state.get("status")
        if state in {"completed", "failed", "cancelled"}:
            break
    if (export_state.get("state") or "") != "completed" or not export_path.exists():
        raise RuntimeError(f"Studio export failed: {export_state}")
        time.sleep(0.4)
    if not export_path.exists():
        raise RuntimeError(f"Studio export did not write {export_path}: {export_state}")

    manifest = {
        "scan": scan,
        "media_ids": media_ids,
        "video_ids": video_ids,
        "project_id": project_id,
        "export_path": str(export_path),
        "first_video_id": video_ids[0] if video_ids else media_ids[0],
        "first_photo_id": next((item for item in media_ids if item not in video_ids), media_ids[0]),
    }
    return manifest
