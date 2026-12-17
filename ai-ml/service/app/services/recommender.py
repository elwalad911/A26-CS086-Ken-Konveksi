import json
from pathlib import Path
from typing import Any

import joblib
import pandas as pd

from app.config import settings
from app.schemas import ProductRecommendation, RecommendRequest, RecommendResponse

FEATURES = [
    "budget_per_pcs",
    "jumlah_pcs",
    "kategori_produk",
    "jenis_item",
    "penyedia_bahan",
    "use_case",
    "environment",
    "priority",
]


class ProductRecommenderService:
    """Loads the trained Scikit-Learn pipeline and serves budget-aware recommendations."""

    def __init__(
        self,
        model_path: Path = settings.model_path,
        catalog_path: Path = settings.catalog_path,
    ) -> None:
        self.model_path = Path(model_path)
        self.catalog_path = Path(catalog_path)
        self.model: Any = None
        self.catalog: dict[str, dict[str, Any]] = {}

    def load(self) -> None:
        """Load the joblib pipeline and product catalog JSON into memory."""
        if not self.model_path.exists():
            raise FileNotFoundError(f"Model artifact not found: {self.model_path}")
        if not self.catalog_path.exists():
            raise FileNotFoundError(f"Catalog artifact not found: {self.catalog_path}")

        self.model = joblib.load(self.model_path)
        with self.catalog_path.open("r", encoding="utf-8") as f:
            self.catalog = json.load(f)

    @property
    def is_ready(self) -> bool:
        return self.model is not None and bool(self.catalog)

    @property
    def classes_count(self) -> int:
        if self.model is None:
            return 0
        return len(self.model.classes_)

    def predict_top_k(self, payload: RecommendRequest) -> RecommendResponse:
        """Run inference and apply budget & category-aware re-ranking."""
        if not self.is_ready:
            raise RuntimeError("Recommender model is not loaded")

        top_k = payload.top_k or settings.default_top_k
        budget_tolerance = payload.budget_tolerance or settings.default_budget_tolerance

        row = {feat: getattr(payload, feat) for feat in FEATURES}
        input_df = pd.DataFrame([row])[FEATURES]

        probs = self.model.predict_proba(input_df)[0]
        classes = self.model.classes_

        budget = payload.budget_per_pcs
        req_cat = (payload.kategori_produk or "").strip()
        is_wildcard_cat = req_cat.lower() in {"", "semua", "all", "*"}

        candidates: list[dict[str, Any]] = []
        for cls, prob in zip(classes, probs):
            meta = self.catalog.get(cls, {})
            est_price = int(meta.get("median_harga_rp", budget))
            meta_cat = str(meta.get("kategori_produk", "")).strip()
            same_category = True if is_wildcard_cat else (meta_cat.lower() == req_cat.lower())
            within_budget = est_price <= budget * budget_tolerance

            # Mild penalty if outside requested category or over budget tolerance
            adjusted_score = float(prob)
            if not same_category:
                adjusted_score *= 0.4
            if not within_budget:
                adjusted_score *= 0.6

            candidates.append(
                {
                    "id_produk": str(cls),
                    "nama_item": meta.get("nama_item", str(cls)),
                    "kategori_produk": meta.get("kategori_produk", "-"),
                    "bahan": meta.get("bahan", "-"),
                    "estimasi_harga_rp": est_price,
                    "min_harga_rp": meta.get("min_harga_rp"),
                    "max_harga_rp": meta.get("max_harga_rp"),
                    "supported_jenis": meta.get("supported_jenis", []),
                    "raw_probability": round(float(prob), 4),
                    "match_score": round(adjusted_score, 4),
                    "within_budget": within_budget,
                }
            )

        candidates.sort(key=lambda x: x["match_score"], reverse=True)
        top_recs = candidates[:top_k]

        recommendations = [
            ProductRecommendation(rank=rank, **item)
            for rank, item in enumerate(top_recs, start=1)
        ]
        return RecommendResponse(recommendations=recommendations)
