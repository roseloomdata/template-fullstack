"""Pure ASGI middlewares wrapping the whole app (the API and the built
frontend alike)."""

import base64
import hashlib
import ipaddress
import re

from starlette.types import ASGIApp, Message, Receive, Scope, Send

from app.core.config import settings


class ProxyClientMiddleware:
    """The client's address, as the trusted proxies in front of the app saw it.

    Each proxy appends the address it received the connection from at the end
    of X-Forwarded-For; only those entries are reliable, as the start of the
    list is whatever the client sent. With `settings.trusted_proxy_hops` = N,
    the N-th entry from the right is the client; with 0 (the default), the
    header is ignored and the socket's peer is the client.
    """

    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        hops = settings.trusted_proxy_hops
        if hops > 0 and scope["type"] in ("http", "websocket"):
            entries = [
                entry.strip()
                for name, value in scope["headers"]
                if name == b"x-forwarded-for"
                for entry in value.decode("latin-1").split(",")
                if entry.strip()
            ]
            if entries:
                # Fewer entries than proxies: the request skipped some of
                # them; the leftmost is the closest to the client we have.
                host = entries[-hops] if len(entries) >= hops else entries[0]
                if _is_ip(host):
                    port = scope["client"][1] if scope.get("client") else 0
                    scope = {**scope, "client": (host, port)}
        await self.app(scope, receive, send)


def _is_ip(value: str) -> bool:
    try:
        ipaddress.ip_address(value)
    except ValueError:
        return False
    return True


def inline_script_hashes(html: str) -> list[str]:
    """The CSP sources ('sha256-…') of the inline scripts of a page: the
    built index.html's first-paint script (frontend/index.html)."""
    digests = (
        hashlib.sha256(b.encode()).digest() for b in _INLINE_SCRIPT.findall(html)
    )
    return [f"'sha256-{base64.b64encode(d).decode()}'" for d in digests]


_INLINE_SCRIPT = re.compile(
    r"<script(?![^>]*\bsrc=)[^>]*>(.*?)</script>", re.DOTALL | re.IGNORECASE
)


def content_security_policy(script_hashes: list[str]) -> str:
    """What the app's pages may load: only from the app itself. Styles allow
    'unsafe-inline' for the components that set them at run time (toasts,
    Base UI's positioning) and the first paint's <style>."""
    return "; ".join(
        (
            "default-src 'self'",
            " ".join(("script-src 'self'", *script_hashes)),
            "style-src 'self' 'unsafe-inline'",
            "img-src 'self' data: blob:",
            "font-src 'self' data:",
            "connect-src 'self'",
            "object-src 'none'",
            "frame-ancestors 'none'",
            "base-uri 'self'",
            "form-action 'self'",
        )
    )


class SecurityHeadersMiddleware:
    """The headers every answer carries: a Content-Security-Policy, no
    framing, no MIME sniffing, no referrer sent to other sites, no browser
    features, and HSTS when served over HTTPS. A response that sets one of
    them itself keeps its own."""

    def __init__(self, app: ASGIApp, script_hashes: list[str] | None = None) -> None:
        self.app = app
        headers = {
            "content-security-policy": content_security_policy(script_hashes or []),
            "x-frame-options": "DENY",
            "x-content-type-options": "nosniff",
            "referrer-policy": "same-origin",
            "permissions-policy": "camera=(), microphone=(), geolocation=()",
        }
        if settings.production:
            headers["strict-transport-security"] = "max-age=31536000; includeSubDomains"
        self.headers = [(k.encode(), v.encode()) for k, v in headers.items()]

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        async def send_with_headers(message: Message) -> None:
            if message["type"] == "http.response.start":
                headers = list(message.get("headers", []))
                present = {name.lower() for name, _ in headers}
                headers += [(k, v) for k, v in self.headers if k not in present]
                message = {**message, "headers": headers}
            await send(message)

        await self.app(scope, receive, send_with_headers)
