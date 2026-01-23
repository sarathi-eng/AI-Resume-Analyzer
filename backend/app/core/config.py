from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")

    # Provide either:
    # - LLM_API_KEY (OpenAI / OpenAI-compatible, including OpenRouter)
    # - HF_TOKEN (Hugging Face Router; OpenAI-compatible endpoint)
    llm_api_key: str | None = None
    hf_token: str | None = None

    llm_base_url: str = "https://api.openai.com/v1"
    hf_base_url: str = "https://router.huggingface.co/v1"
    llm_model: str = "gpt-4o-mini"
    # Optional comma-separated fallback list. If set, client tries models in order.
    llm_models: str | None = None
    llm_timeout_seconds: int = 60

    frontend_origin: str = "http://localhost:5173"


settings = Settings()

