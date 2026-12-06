import base64
import hashlib
import hmac
import re
import secrets
from datetime import UTC, datetime, timedelta
from urllib.parse import urlparse

from cryptography.fernet import Fernet, InvalidToken
from itsdangerous import BadSignature, SignatureExpired, URLSafeTimedSerializer

from app.config import settings

SESSION_COOKIE = "repopilot_session"
CSRF_COOKIE = "repopilot_csrf"
OAUTH_STATE_COOKIE = "repopilot_oauth_state"
serializer = URLSafeTimedSerializer(settings.session_secret, salt="repopilot-session")
state_serializer = URLSafeTimedSerializer(settings.session_secret, salt="repopilot-oauth-state")


def _fernet() -> Fernet:
    key = settings.token_encryption_key.strip()
    try:
        return Fernet(key.encode())
    except (ValueError, TypeError):
        digest = hashlib.sha256(key.encode()).digest()
        return Fernet(base64.urlsafe_b64encode(digest))


def encrypt_token(token: str) -> str:
    return _fernet().encrypt(token.encode()).decode()


def decrypt_token(value: str) -> str:
    try:
        return _fernet().decrypt(value.encode()).decode()
    except InvalidToken as exc:
        raise ValueError("encrypted token cannot be decrypted") from exc


def create_session(user_id: str, csrf_token: str | None = None) -> str:
    csrf = csrf_token or secrets.token_urlsafe(32)
    return serializer.dumps({"user_id": user_id, "csrf": csrf})


def read_session(value: str | None) -> dict | None:
    if not value:
        return None
    try:
        return serializer.loads(value, max_age=60 * 60 * 24 * 14)
    except (BadSignature, SignatureExpired):
        return None


def create_oauth_state() -> str:
    return state_serializer.dumps({"nonce": secrets.token_urlsafe(32)})


def verify_oauth_state(value: str) -> bool:
    try:
        state_serializer.loads(value, max_age=600)
        return True
    except (BadSignature, SignatureExpired):
        return False


def create_csrf_token() -> str:
    return secrets.token_urlsafe(32)


def verify_csrf(cookie_value: str | None, header_value: str | None) -> bool:
    if not cookie_value or not header_value:
        return False
    return hmac.compare_digest(cookie_value, header_value)


def parse_github_repository(url: str) -> tuple[str, str]:
    value = url.strip().rstrip("/")
    if value.startswith("git@github.com:"):
        value = value.removeprefix("git@github.com:").removesuffix(".git")
    elif "://" in value:
        parsed = urlparse(value)
        if parsed.scheme != "https" or parsed.netloc.lower() not in {
            "github.com",
            "www.github.com",
        }:
            raise ValueError("only HTTPS GitHub repository URLs are accepted")
        value = parsed.path
    value = value.strip("/")
    if value.endswith(".git"):
        value = value[:-4]
    parts = value.split("/")
    if len(parts) != 2:
        raise ValueError("repository URL must contain owner and repository name")
    owner, repo = parts
    pattern = r"^[A-Za-z0-9_.-]{1,100}$"
    if not re.match(pattern, owner) or not re.match(pattern, repo):
        raise ValueError("invalid GitHub owner or repository name")
    return owner.lower(), repo.lower()


def repository_full_name(owner: str, repo: str) -> str:
    if not re.match(r"^[A-Za-z0-9_.-]{1,100}$", owner) or not re.match(
        r"^[A-Za-z0-9_.-]{1,150}$", repo
    ):
        raise ValueError("invalid repository identifier")
    return f"{owner}/{repo}"


def oauth_expiry(days: int = 365) -> datetime:
    return datetime.now(UTC) + timedelta(days=days)
