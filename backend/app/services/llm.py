from __future__ import annotations

import json
import re
from typing import Any, Dict

import httpx

from app.core.config import settings


class LLMError(RuntimeError):
    pass


def _extract_json_object(text: str) -> Dict[str, Any]:
    """Best-effort JSON extraction from a model response."""
    text = text.strip()

    # First try: direct JSON
    try:
        parsed = json.loads(text)
        if isinstance(parsed, dict):
            return parsed
    except Exception:
        pass

    # Second try: fenced code block
    fenced = re.search(r"```(?:json)?\s*(\{.*?\})\s*```", text, flags=re.S)
    if fenced:
        return json.loads(fenced.group(1))

    # Third try: first {...} object
    first_obj = re.search(r"(\{.*\})", text, flags=re.S)
    if first_obj:
        return json.loads(first_obj.group(1))

    raise LLMError("Model did not return valid JSON.")


async def chat_json(*, system: str, user: str) -> Dict[str, Any]:
    api_key = settings.llm_api_key or settings.hf_token
    if not api_key:
        raise LLMError("Missing API key: set LLM_API_KEY or HF_TOKEN in backend/.env")

    base_url = settings.llm_base_url
    # If user provided an HF token but left base_url as OpenAI default, switch to HF.
    if settings.hf_token and settings.llm_base_url == "https://api.openai.com/v1":
        base_url = settings.hf_base_url

    url = base_url.rstrip("/") + "/chat/completions"
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
    }

    models: list[str]
    if settings.llm_models and settings.llm_models.strip():
        models = [m.strip() for m in settings.llm_models.split(",") if m.strip()]
    else:
        models = [settings.llm_model]

    last_error: Exception | None = None

    timeout = httpx.Timeout(settings.llm_timeout_seconds)
    async with httpx.AsyncClient(timeout=timeout) as client:
        for model in models:
            payload = {
                "model": model,
                "messages": [
                    {"role": "system", "content": system},
                    {"role": "user", "content": user},
                ],
                "temperature": 0.2,
            }

            try:
                resp = await client.post(url, headers=headers, json=payload)
                if resp.status_code >= 400:
                    # If auth is broken, don't loop models.
                    if resp.status_code in {401, 403}:
                        raise LLMError(f"LLM auth failed ({resp.status_code}): {resp.text}")

                    last_error = LLMError(
                        f"LLM request failed for model '{model}' ({resp.status_code}): {resp.text}"
                    )
                    continue

                data = resp.json()
                content = data["choices"][0]["message"]["content"]
                return _extract_json_object(content)
            except LLMError as exc:
                last_error = exc
                continue
            except Exception as exc:
                last_error = exc
                continue

    tried = ", ".join(models)
    raise LLMError(f"All models failed. Tried: {tried}. Last error: {last_error}")

