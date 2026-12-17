from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = BACKEND_DIR.parent


class Settings(BaseSettings):
    """Application configuration loaded from environment variables or defaults."""

    app_name: str = "KenKonveksi Product Recommender API"
    app_version: str = "1.0.0"
    model_path: Path = PROJECT_ROOT / "ml_artifacts" / "kenkonveksi_recommender.joblib"
    catalog_path: Path = PROJECT_ROOT / "ml_artifacts" / "product_catalog.json"
    default_top_k: int = 3
    default_budget_tolerance: float = 1.10
    cors_origins: list[str] = ["http://localhost:3000", "http://127.0.0.1:3000"]

    model_config = SettingsConfigDict(
        env_prefix="ML_",
        env_file=str(PROJECT_ROOT / ".env.local"),
        extra="ignore",
    )


settings = Settings()
