import pytest
from app.security import (
    create_csrf_token,
    create_session,
    decrypt_token,
    encrypt_token,
    parse_github_repository,
    read_session,
    repository_full_name,
    verify_csrf,
    verify_oauth_state,
)


def test_encrypt_token_round_trip() -> None:
    encrypted = encrypt_token("github-secret-token")
    assert encrypted != "github-secret-token"
    assert decrypt_token(encrypted) == "github-secret-token"


def test_session_signature_and_expiry_data() -> None:
    session = create_session("user-123")
    payload = read_session(session)
    assert payload is not None
    assert payload["user_id"] == "user-123"
    assert read_session("tampered.value") is None


def test_csrf_requires_matching_values() -> None:
    token = create_csrf_token()
    assert verify_csrf(token, token)
    assert not verify_csrf(token, "different")
    assert not verify_csrf(None, token)


def test_oauth_state_signature_is_verified() -> None:
    from app.security import create_oauth_state

    state = create_oauth_state()
    assert verify_oauth_state(state)
    assert not verify_oauth_state(state + "tampered")


@pytest.mark.parametrize(
    ("url", "expected"),
    [
        ("https://github.com/HSG6/RepoPilot", ("hsg6", "repopilot")),
        ("https://github.com/HSG6/RepoPilot.git", ("hsg6", "repopilot")),
        ("git@github.com:HSG6/RepoPilot.git", ("hsg6", "repopilot")),
        ("HSG6/RepoPilot", ("hsg6", "repopilot")),
    ],
)
def test_parse_repository_url(url: str, expected: tuple[str, str]) -> None:
    assert parse_github_repository(url) == expected


@pytest.mark.parametrize(
    "url",
    [
        "http://github.com/HSG6/RepoPilot",
        "https://evil.example/HSG6/RepoPilot",
        "https://github.com/HSG6",
        "https://github.com/HSG6/RepoPilot/issues",
    ],
)
def test_parse_repository_url_rejects_unsafe_values(url: str) -> None:
    with pytest.raises(ValueError):
        parse_github_repository(url)


def test_repository_full_name_validates_path_segments() -> None:
    assert repository_full_name("HSG6", "RepoPilot") == "HSG6/RepoPilot"
    with pytest.raises(ValueError):
        repository_full_name("HSG6", "../secret")
