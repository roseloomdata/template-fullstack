from pathlib import Path
from urllib.parse import urlsplit

from pydantic_settings import BaseSettings, SettingsConfigDict

DEV_SECRET_KEY = "dev-only-insecure-secret-key-change-me"  # noqa: S105


class Settings(BaseSettings):
    """Runtime configuration, read from environment variables and `.env`."""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # Name shown in the API's OpenAPI schema.
    app_name: str = "App"
    # Public address of the app: used to check request origins (CSRF) and to
    # decide whether the app runs in production (HTTPS).
    public_url: str = "http://localhost:5173"
    # MUST be set to a long random value in production (app.main refuses to
    # start otherwise). Use it to derive keys, sign tokens, etc.
    secret_key: str = DEV_SECRET_KEY
    # Proxies in front of the app that each append the address they received
    # the connection from to X-Forwarded-For: the client is that many entries
    # from the right (app.core.middleware). 0: the header is ignored, the
    # socket's peer is the client. Set it to 1 behind one load balancer or
    # reverse proxy.
    trusted_proxy_hops: int = 0

    # Database
    database_url: str = "postgresql+psycopg://app:app@localhost:5432/app"

    # Built frontend served by the backend in production (one image, one
    # domain). Empty in development, where Vite serves it.
    frontend_dist: Path | None = None

    @property
    def production(self) -> bool:
        """Served over HTTPS: the startup guards apply (app.main)."""
        return self.public_url.startswith("https://")

    @property
    def public_origin(self) -> str:
        """Scheme, host and port of public_url, as browsers send in Origin."""
        parts = urlsplit(self.public_url)
        return f"{parts.scheme}://{parts.netloc}"


settings = Settings()
