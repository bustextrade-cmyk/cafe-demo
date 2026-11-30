#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Локальный сервер кафе: статика + заказы + админка."""

from __future__ import annotations

import hashlib
import hmac
import json
import secrets
import threading
import time
import uuid
from http import HTTPStatus
from http.cookies import SimpleCookie
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

ROOT = Path(__file__).resolve().parent
DATA_DIR = ROOT / "data"
ORDERS_FILE = DATA_DIR / "orders.json"
SESSIONS_FILE = DATA_DIR / "sessions.json"

ADMIN_USER = "admin"
ADMIN_PASS = "admin123"
HOST = "127.0.0.1"
PORT = 501
COOKIE_NAME = "polden_admin"
SESSION_TTL = 60 * 60 * 24 * 7  # 7 days

_lock = threading.Lock()


def _ensure_data() -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    if not ORDERS_FILE.exists():
        ORDERS_FILE.write_text("[]", encoding="utf-8")
    if not SESSIONS_FILE.exists():
        SESSIONS_FILE.write_text("{}", encoding="utf-8")


def _read_json(path: Path, default):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return default


def _write_json(path: Path, data) -> None:
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    tmp.replace(path)


def load_orders() -> list:
    with _lock:
        data = _read_json(ORDERS_FILE, [])
        return data if isinstance(data, list) else []


def save_orders(orders: list) -> None:
    with _lock:
        _write_json(ORDERS_FILE, orders)


def load_sessions() -> dict:
    with _lock:
        data = _read_json(SESSIONS_FILE, {})
        return data if isinstance(data, dict) else {}


def save_sessions(sessions: dict) -> None:
    with _lock:
        _write_json(SESSIONS_FILE, sessions)


def purge_sessions(sessions: dict) -> dict:
    now = time.time()
    return {k: v for k, v in sessions.items() if float(v.get("exp", 0)) > now}


def create_session() -> str:
    token = secrets.token_urlsafe(32)
    sessions = purge_sessions(load_sessions())
    sessions[token] = {"exp": time.time() + SESSION_TTL, "user": ADMIN_USER}
    save_sessions(sessions)
    return token


def valid_session(token: str | None) -> bool:
    if not token:
        return False
    sessions = purge_sessions(load_sessions())
    save_sessions(sessions)
    return token in sessions


def check_password(user: str, password: str) -> bool:
    u_ok = hmac.compare_digest(user.encode(), ADMIN_USER.encode())
    p_ok = hmac.compare_digest(password.encode(), ADMIN_PASS.encode())
    return u_ok and p_ok


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def log_message(self, fmt: str, *args) -> None:
        print(f"[{self.log_date_time_string()}] {self.address_string()} {fmt % args}")

    def _json(self, code: int, payload) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def _read_body(self) -> dict:
        length = int(self.headers.get("Content-Length") or 0)
        raw = self.rfile.read(length) if length else b"{}"
        try:
            data = json.loads(raw.decode("utf-8") or "{}")
            return data if isinstance(data, dict) else {}
        except json.JSONDecodeError:
            return {}

    def _cookie_token(self) -> str | None:
        raw = self.headers.get("Cookie")
        if not raw:
            return None
        jar = SimpleCookie()
        jar.load(raw)
        morsel = jar.get(COOKIE_NAME)
        return morsel.value if morsel else None

    def _set_auth_cookie(self, token: str) -> None:
        self.send_header(
            "Set-Cookie",
            f"{COOKIE_NAME}={token}; Path=/; HttpOnly; SameSite=Lax; Max-Age={SESSION_TTL}",
        )

    def _clear_auth_cookie(self) -> None:
        self.send_header(
            "Set-Cookie",
            f"{COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0",
        )

    def _require_admin(self) -> bool:
        if valid_session(self._cookie_token()):
            return True
        self._json(HTTPStatus.UNAUTHORIZED, {"ok": False, "error": "unauthorized"})
        return False

    def do_OPTIONS(self) -> None:  # noqa: N802
        self.send_response(HTTPStatus.NO_CONTENT)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, PATCH, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def do_GET(self) -> None:  # noqa: N802
        parsed = urlparse(self.path)
        path = parsed.path.rstrip("/") or "/"

        if path == "/api/health":
            self._json(HTTPStatus.OK, {"ok": True})
            return

        if path == "/api/admin/me":
            ok = valid_session(self._cookie_token())
            self._json(HTTPStatus.OK, {"ok": ok, "user": ADMIN_USER if ok else None})
            return

        if path == "/api/orders":
            if not self._require_admin():
                return
            orders = sorted(load_orders(), key=lambda o: o.get("created_at", ""), reverse=True)
            self._json(HTTPStatus.OK, {"ok": True, "orders": orders})
            return

        if path in ("/admin", "/admin/"):
            self.path = "/admin/index.html"
            return super().do_GET()

        return super().do_GET()

    def do_POST(self) -> None:  # noqa: N802
        parsed = urlparse(self.path)
        path = parsed.path.rstrip("/") or "/"

        if path == "/api/admin/login":
            data = self._read_body()
            user = str(data.get("username") or "").strip()
            password = str(data.get("password") or "")
            if not check_password(user, password):
                self._json(HTTPStatus.UNAUTHORIZED, {"ok": False, "error": "bad_credentials"})
                return
            token = create_session()
            body = json.dumps({"ok": True, "user": ADMIN_USER}, ensure_ascii=False).encode("utf-8")
            self.send_response(HTTPStatus.OK)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self._set_auth_cookie(token)
            self.end_headers()
            self.wfile.write(body)
            return

        if path == "/api/admin/logout":
            token = self._cookie_token()
            if token:
                sessions = load_sessions()
                sessions.pop(token, None)
                save_sessions(sessions)
            body = b'{"ok":true}'
            self.send_response(HTTPStatus.OK)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self._clear_auth_cookie()
            self.end_headers()
            self.wfile.write(body)
            return

        if path == "/api/orders":
            data = self._read_body()
            name = str(data.get("name") or "").strip()
            phone = str(data.get("phone") or "").strip()
            fulfillment = str(data.get("fulfillment") or "delivery").strip()
            address = str(data.get("address") or "").strip()
            when = str(data.get("time") or "").strip()
            comment = str(data.get("comment") or "").strip()
            items = data.get("items") or []
            totals = data.get("totals") or {}

            if not name or not phone:
                self._json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": "name_phone_required"})
                return
            if fulfillment not in ("delivery", "pickup"):
                self._json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": "bad_fulfillment"})
                return
            if fulfillment == "delivery" and not address:
                self._json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": "address_required"})
                return
            if not isinstance(items, list) or not items:
                self._json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": "empty_cart"})
                return

            clean_items = []
            for it in items[:40]:
                if not isinstance(it, dict):
                    continue
                clean_items.append(
                    {
                        "id": str(it.get("id") or "")[:64],
                        "name": str(it.get("name") or "")[:120],
                        "price": int(it.get("price") or 0),
                        "qty": max(1, min(99, int(it.get("qty") or 1))),
                    }
                )
            if not clean_items:
                self._json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": "empty_cart"})
                return

            order = {
                "id": str(uuid.uuid4())[:8].upper(),
                "created_at": time.strftime("%Y-%m-%dT%H:%M:%S"),
                "status": "new",
                "name": name[:80],
                "phone": phone[:40],
                "fulfillment": fulfillment,
                "address": address[:200] if fulfillment == "delivery" else "",
                "time": when[:80],
                "comment": comment[:500],
                "items": clean_items,
                "totals": {
                    "sub": int(totals.get("sub") or 0),
                    "discount": int(totals.get("discount") or 0),
                    "delivery": int(totals.get("delivery") or 0),
                    "total": int(totals.get("total") or 0),
                },
            }

            orders = load_orders()
            orders.append(order)
            save_orders(orders)
            self._json(HTTPStatus.CREATED, {"ok": True, "order": order})
            return

        self._json(HTTPStatus.NOT_FOUND, {"ok": False, "error": "not_found"})

    def do_PATCH(self) -> None:  # noqa: N802
        parsed = urlparse(self.path)
        path = parsed.path.rstrip("/") or "/"

        if path.startswith("/api/orders/"):
            if not self._require_admin():
                return
            order_id = path.split("/api/orders/", 1)[-1].strip("/")
            data = self._read_body()
            status = str(data.get("status") or "").strip()
            allowed = {"new", "cooking", "delivery", "done", "cancelled"}
            if status not in allowed:
                self._json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": "bad_status"})
                return
            orders = load_orders()
            found = None
            for o in orders:
                if o.get("id") == order_id:
                    o["status"] = status
                    o["updated_at"] = time.strftime("%Y-%m-%dT%H:%M:%S")
                    found = o
                    break
            if not found:
                self._json(HTTPStatus.NOT_FOUND, {"ok": False, "error": "not_found"})
                return
            save_orders(orders)
            self._json(HTTPStatus.OK, {"ok": True, "order": found})
            return

        self._json(HTTPStatus.NOT_FOUND, {"ok": False, "error": "not_found"})


def main() -> None:
    _ensure_data()
    # fingerprint so logs show demo credentials are intentional
    print(f"Полдень server → http://{HOST}:{PORT}/")
    print(f"Админка       → http://{HOST}:{PORT}/admin")
    print(f"Логин: {ADMIN_USER} / {ADMIN_PASS}")
    print(f"hash:{hashlib.sha256(ADMIN_PASS.encode()).hexdigest()[:8]}")
    httpd = ThreadingHTTPServer((HOST, PORT), Handler)
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nstop")
    finally:
        httpd.server_close()


if __name__ == "__main__":
    main()
