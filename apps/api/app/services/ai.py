from __future__ import annotations

from typing import Any

import httpx

from app.config import settings

ACTIONS = {
    "explain_structure": "Explain the repository structure and likely project workflow.",
    "summarize_issue": "Summarize the issue, state uncertainties, and list missing information.",
    "summarize_pull_request": "Summarize the pull request, its risks, and requested review areas.",
    "draft_issue": "Draft a clear issue description with context and acceptance criteria.",
    "draft_pull_request": "Draft a pull request description with testing and risk notes.",
    "readme_suggestions": "Suggest concrete README improvements.",
    "explain_ci": "Explain the likely CI failure and suggest safe next diagnostic steps.",
    "changelog_draft": "Draft a changelog grouped by Added, Changed, Fixed, and Removed.",
    "explain_commit": "Explain the commit in plain language without claiming unverified intent.",
    "onboarding_suggestions": "Suggest contributor onboarding improvements.",
}


class AIProviderError(RuntimeError):
    pass


class AIProvider:
    name = "openai-compatible"

    def generate(self, action: str, content: str) -> dict[str, Any]:
        if not settings.ai_api_key or not settings.ai_model:
            raise AIProviderError(
                "AI integration is not configured. Set AI_API_KEY and AI_MODEL on the server."
            )
        instruction = ACTIONS.get(action, "Help the user understand this repository content.")
        safe_content = content[: settings.ai_max_content_chars]
        system = (
            "You are RepoPilot's repository assistant. Be concise, factual, and explicit about uncertainty. "
            "Never invent repository facts, people, test results, or security guarantees. Mark the response as "
            "AI-assisted content."
        )
        payload = {
            "model": settings.ai_model,
            "temperature": 0.2,
            "messages": [
                {"role": "system", "content": system},
                {
                    "role": "user",
                    "content": f"{instruction}\n\nRepository content:\n{safe_content}",
                },
            ],
        }
        url = settings.ai_api_base_url.rstrip("/") + "/chat/completions"
        try:
            with httpx.Client(timeout=45.0) as client:
                response = client.post(
                    url,
                    headers={
                        "Authorization": f"Bearer {settings.ai_api_key}",
                        "Content-Type": "application/json",
                    },
                    json=payload,
                )
            if response.status_code >= 400:
                raise AIProviderError(f"AI provider returned HTTP {response.status_code}.")
            data = response.json()
            content_text = data["choices"][0]["message"]["content"]
        except (httpx.HTTPError, KeyError, IndexError, ValueError) as exc:
            raise AIProviderError("The AI provider could not generate a response.") from exc
        return {
            "action": action,
            "content": content_text,
            "provider": self.name,
            "model": settings.ai_model,
            "ai_assisted": True,
            "source_character_count": len(safe_content),
            "truncated": len(content) > len(safe_content),
        }
