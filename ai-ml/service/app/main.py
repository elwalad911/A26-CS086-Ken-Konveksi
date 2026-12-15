from contextlib import asynccontextmanager
from typing import Any

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.services.recommender import ProductRecommenderService
from app.schemas import HealthResponse, RecommendRequest, RecommendResponse

recommender_service = ProductRecommenderService()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    recommender_service.load()
    yield


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", response_model=HealthResponse, tags=["system"])
def health_check() -> HealthResponse:
    """Return service health and loaded model metadata."""
    return HealthResponse(
        status="ok" if recommender_service.is_ready else "degraded",
        model_loaded=recommender_service.is_ready,
        catalog_items=len(recommender_service.catalog),
        classes_count=recommender_service.classes_count,
    )


@app.get("/api/ml/catalog", tags=["ml"])
def get_catalog() -> dict[str, Any]:
    """Return product catalog metadata used for inference and UI display."""
    if not recommender_service.is_ready:
        raise HTTPException(status_code=503, detail="Model or catalog not loaded")
    return {"items": list(recommender_service.catalog.values())}


@app.post("/api/ml/recommend-products", response_model=RecommendResponse, tags=["ml"])
def recommend_products(payload: RecommendRequest) -> RecommendResponse:
    """Recommend top-K KenKonveksi products based on customer needs and budget."""
    if not recommender_service.is_ready:
        raise HTTPException(status_code=503, detail="Recommender model is not ready")
    return recommender_service.predict_top_k(payload)
