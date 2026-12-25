import os
from dataclasses import dataclass
from dotenv import load_dotenv

load_dotenv()


def _bool(name: str, default: bool = False) -> bool:
    val = os.getenv(name)
    if val is None:
        return default
    return val.strip().lower() in ("1", "true", "yes", "on")


def _db_url(url: str) -> str:
    """Normalise a database URL. Managed Postgres (Neon, Render, Heroku) often hands out a
    'postgres://' URL, which SQLAlchemy no longer recognises; rewrite it to 'postgresql://'."""
    url = (url or "").strip()
    if url.startswith("postgres://"):
        url = "postgresql://" + url[len("postgres://"):]
    # Pin the driver to psycopg2 (what we ship). A bare 'postgresql://' lets SQLAlchemy pick a
    # default that may be a driver we don't install.
    if url.startswith("postgresql://"):
        url = "postgresql+psycopg2://" + url[len("postgresql://"):]
    return url


@dataclass(frozen=True)
class Settings:
    database_url: str = _db_url(os.getenv("DATABASE_URL", "sqlite:///./twiggy.db"))
    jwt_secret: str = os.getenv("JWT_SECRET", "change-me")
    jwt_expiry_days: int = int(os.getenv("JWT_EXPIRY_DAYS", "7"))

    default_budget: int = int(os.getenv("DEFAULT_BUDGET", "500"))
    high_value: int = int(os.getenv("HIGH_VALUE_THRESHOLD", "2000"))
    max_qty: int = int(os.getenv("MAX_QTY", "20"))
    default_search_limit: int = int(os.getenv("DEFAULT_SEARCH_LIMIT", "10"))
    max_search_limit: int = int(os.getenv("MAX_SEARCH_LIMIT", "30"))

    confirm_ttl_seconds: int = int(os.getenv("CONFIRM_TTL_SECONDS", "300"))
    sim_seconds_per_min: float = float(os.getenv("SIM_SECONDS_PER_MIN", "4"))

    max_steps: int = int(os.getenv("MAX_STEPS", "8"))
    max_stored: int = int(os.getenv("MAX_STORED", "80"))

    llm_base_url: str = os.getenv("LLM_BASE_URL", "https://api.groq.com/openai/v1").rstrip("/")
    llm_api_key: str = os.getenv("LLM_API_KEY", "")
    llm_model: str = os.getenv("LLM_MODEL", "llama-3.3-70b-versatile")
    llm_include_usage: bool = _bool("LLM_INCLUDE_USAGE", False)
    llm_fallback_model: str = os.getenv("LLM_FALLBACK_MODEL", "openai/gpt-oss-20b")
    llm_reasoning_effort: str = os.getenv("LLM_REASONING_EFFORT", "low")
    llm_max_retries: int = int(os.getenv("LLM_MAX_RETRIES", "6"))
    llm_max_wait_seconds: float = float(os.getenv("LLM_MAX_WAIT_SECONDS", "60"))
    log_level: str = os.getenv("LOG_LEVEL", "INFO").strip().upper()
    ui_poll_interval_ms: int = int(os.getenv("UI_POLL_INTERVAL_MS", "2000"))

    eval_delay_seconds: float = float(os.getenv("EVAL_DELAY_SECONDS", "1.5"))
    eval_timeout_seconds: float = float(os.getenv("EVAL_TIMEOUT_SECONDS", "60"))
    eval_max_turns: int = int(os.getenv("EVAL_MAX_TURNS", "4"))
    eval_intents_path: str = os.getenv("EVAL_INTENTS_PATH", "data/twiggy_genie_v1/intents.json")
    llm_price_in_per_m: str = os.getenv("LLM_PRICE_IN_PER_M", "")
    llm_price_out_per_m: str = os.getenv("LLM_PRICE_OUT_PER_M", "")


settings = Settings()
