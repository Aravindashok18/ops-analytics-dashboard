from fastapi import FastAPI, HTTPException

from db import load_daily_series, list_product_ids
from forecasting import fit_and_forecast, HORIZON

app = FastAPI(title="Demand Forecast Service")


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/forecast/{product_id}")
def forecast(product_id: str):
    series = load_daily_series(product_id)
    if series.empty:
        raise HTTPException(404, f"No history found for product '{product_id}'")

    pred = fit_and_forecast(series, HORIZON)
    return {
        "productId": product_id,
        "horizonDays": HORIZON,
        "history": {d.strftime("%Y-%m-%d"): float(v) for d, v in series.items()},
        "forecast": {d.strftime("%Y-%m-%d"): round(float(v), 1) for d, v in pred.items()},
        "method": "Holt-Winters exponential smoothing (additive trend + weekly seasonality)"
                  if len(series) >= 14 else "seasonal-naive (insufficient history for Holt-Winters)",
    }


@app.get("/products")
def products():
    return {"productIds": list_product_ids()}
