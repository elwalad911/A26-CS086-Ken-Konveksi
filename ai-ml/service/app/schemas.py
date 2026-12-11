from typing import Optional
from pydantic import BaseModel, Field


class RecommendRequest(BaseModel):
    """Input payload matching the features used during model training."""

    budget_per_pcs: int = Field(..., gt=0, description="Budget per pcs dalam Rupiah", examples=[100000])
    jumlah_pcs: int = Field(..., ge=1, description="Jumlah pesanan dalam pcs", examples=[30])
    kategori_produk: str = Field(..., min_length=1, description="Kategori produk (e.g. Celana, Jaket, Kemeja, Bordir)", examples=["Celana"])
    jenis_item: str = Field(..., min_length=1, description="Jenis layanan/item (e.g. Produksi, Stok, Ongkos proses, Bordir)", examples=["Produksi"])
    penyedia_bahan: str = Field(..., min_length=1, description="Penyedia bahan (Konveksi atau Pelanggan)", examples=["Pelanggan"])
    use_case: str = Field(..., min_length=1, description="Kebutuhan penggunaan", examples=["brand_clothing"])
    environment: str = Field(..., min_length=1, description="Lingkungan pemakaian", examples=["outdoor_panas"])
    priority: str = Field(..., min_length=1, description="Prioritas utama pelanggan", examples=["hemat_biaya"])
    top_k: Optional[int] = Field(default=None, ge=1, le=24, description="Jumlah rekomendasi teratas yang dikembalikan")
    budget_tolerance: Optional[float] = Field(default=None, ge=1.0, le=3.0, description="Faktor toleransi budget (default 1.10 = +10%)")


class ProductRecommendation(BaseModel):
    """Single recommended product item."""

    rank: int
    id_produk: str
    nama_item: str
    kategori_produk: str
    bahan: str
    estimasi_harga_rp: int
    min_harga_rp: Optional[int] = None
    max_harga_rp: Optional[int] = None
    supported_jenis: list[str] = Field(default_factory=list)
    raw_probability: float
    match_score: float
    within_budget: bool


class RecommendResponse(BaseModel):
    """Response payload containing ranked product recommendations."""

    recommendations: list[ProductRecommendation]


class HealthResponse(BaseModel):
    """Service health and model readiness status."""

    status: str
    model_loaded: bool
    catalog_items: int
    classes_count: int
