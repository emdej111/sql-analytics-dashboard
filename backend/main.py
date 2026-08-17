import os
from datetime import date
from pathlib import Path
from typing import Any, Literal

from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import TextClause, text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

try:
    # Package import (the root main.py does `from backend.main import app`).
    from . import schemas
    from .database import get_db
except ImportError:
    # Standalone import (`uvicorn main:app` run from inside backend/, or pytest).
    import schemas
    from database import get_db

app = FastAPI(title="SQL Analytics Dashboard API")

# Comma-separated list of allowed frontend origins, e.g.
# "http://localhost:5173,https://my-frontend.vercel.app". Defaults to just
# the local Vite dev server so the API stays usable out of the box.
allowed_origins = [
    origin.strip()
    for origin in os.getenv("ALLOWED_ORIGINS", "http://localhost:5173").split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(SQLAlchemyError)
def handle_db_error(request, exc: SQLAlchemyError):
    return JSONResponse(
        status_code=503,
        content={"detail": "Database is unavailable. Please try again later."},
    )


SQL_DIR = Path(__file__).resolve().parent / "sql"


def _load_query(name: str) -> TextClause:
    """Load backend/sql/<name>.sql; its :placeholders become bound parameters."""
    return text((SQL_DIR / f"{name}.sql").read_text(encoding="utf-8"))


# Read once at startup, so a missing file fails the deploy instead of a request.
KPIS_SQL = _load_query("kpis")
SALES_OVER_TIME_SQL = _load_query("sales-over-time")
TOP_PRODUCTS_SQL = _load_query("top-products")
SALES_BY_TERRITORY_SQL = _load_query("sales-by-territory")
SALES_BY_CATEGORY_SQL = _load_query("sales-by-category")


def _filter_params(start_date: date | None, end_date: date | None, territory_id: int | None) -> dict[str, Any]:
    """Validate the filters shared by every endpoint and return them as SQL parameters."""
    if start_date and end_date and start_date > end_date:
        raise HTTPException(status_code=400, detail="start_date must be on or before end_date")
    return {
        "start_date": start_date,
        "end_date": end_date,
        # 0 is not a valid id and has always meant "all territories".
        "territory_id": territory_id or None,
    }


@app.get("/health")
def health_check():
    return {"status": "ok"}


@app.get("/api/kpis", response_model=schemas.KPIResponse)
def get_kpis(
    start_date: date | None = Query(None, description="Inclusive lower bound on order_date"),
    end_date: date | None = Query(None, description="Inclusive upper bound on order_date"),
    territory_id: int | None = Query(None, description="Only orders from this sales territory"),
    db: Session = Depends(get_db),
):
    filters = _filter_params(start_date, end_date, territory_id)

    result = db.execute(KPIS_SQL, filters).one()
    total_sales = float(result.total_sales)
    total_orders = result.total_orders
    average_order_value = total_sales / total_orders if total_orders else 0.0

    return schemas.KPIResponse(
        total_sales=round(total_sales, 2),
        total_orders=total_orders,
        average_order_value=round(average_order_value, 2),
        total_customers=result.total_customers,
    )


@app.get("/api/sales-over-time", response_model=list[schemas.SalesOverTimePoint])
def get_sales_over_time(
    start_date: date | None = Query(None),
    end_date: date | None = Query(None),
    territory_id: int | None = Query(None, description="Only orders from this sales territory"),
    granularity: Literal["week", "month"] = Query("month"),
    db: Session = Depends(get_db),
):
    filters = _filter_params(start_date, end_date, territory_id)

    rows = db.execute(SALES_OVER_TIME_SQL, {**filters, "granularity": granularity})

    return [
        schemas.SalesOverTimePoint(
            period=row.period.date().isoformat(),
            total_sales=round(float(row.total_sales), 2),
        )
        for row in rows
    ]


@app.get("/api/top-products", response_model=list[schemas.TopProduct])
def get_top_products(
    start_date: date | None = Query(None),
    end_date: date | None = Query(None),
    territory_id: int | None = Query(None, description="Only orders from this sales territory"),
    limit: int = Query(10, ge=1, le=100),
    db: Session = Depends(get_db),
):
    filters = _filter_params(start_date, end_date, territory_id)

    rows = db.execute(TOP_PRODUCTS_SQL, {**filters, "limit": limit})

    return [
        schemas.TopProduct(
            product_id=row.product_id,
            product_name=row.product_name,
            category=row.category,
            total_revenue=round(float(row.total_revenue), 2),
            units_sold=int(row.units_sold),
        )
        for row in rows
    ]


@app.get("/api/sales-by-territory", response_model=list[schemas.TerritorySales])
def get_sales_by_territory(
    start_date: date | None = Query(None),
    end_date: date | None = Query(None),
    territory_id: int | None = Query(None, description="Only orders from this sales territory"),
    db: Session = Depends(get_db),
):
    filters = _filter_params(start_date, end_date, territory_id)

    rows = db.execute(SALES_BY_TERRITORY_SQL, filters)

    return [
        schemas.TerritorySales(
            territory_id=row.territory_id,
            territory_name=row.territory_name,
            total_sales=round(float(row.total_sales), 2),
        )
        for row in rows
    ]


@app.get("/api/sales-by-category", response_model=list[schemas.CategorySales])
def get_sales_by_category(
    start_date: date | None = Query(None),
    end_date: date | None = Query(None),
    territory_id: int | None = Query(None, description="Only orders from this sales territory"),
    db: Session = Depends(get_db),
):
    filters = _filter_params(start_date, end_date, territory_id)

    rows = db.execute(SALES_BY_CATEGORY_SQL, filters)

    return [
        schemas.CategorySales(category=row.category, total_sales=round(float(row.total_sales), 2))
        for row in rows
    ]
