"""
Real backtest: for each product, holds out the last 7 real days, fits
Holt-Winters on everything before that, forecasts those 7 days, and compares
against what actually happened. Writes results.json with genuine MAE/MAPE
per product — not an assumed accuracy number.

Run: python run_backtest.py
"""
import json

from db import list_product_ids, load_daily_series
from forecasting import backtest


def main():
    results = {}
    for product_id in list_product_ids():
        series = load_daily_series(product_id)
        result = backtest(series)
        if result:
            results[product_id] = result
            print(f"{product_id}: MAE={result['mae']:.2f} units, MAPE={result['mape_pct']:.1f}%")

    if results:
        maes = [r["mae"] for r in results.values()]
        mapes = [r["mape_pct"] for r in results.values()]
        summary = {"mean_mae": sum(maes) / len(maes), "mean_mape_pct": sum(mapes) / len(mapes)}
        print(f"\nAcross {len(results)} products: mean MAE={summary['mean_mae']:.2f} units, "
              f"mean MAPE={summary['mean_mape_pct']:.1f}%")
        results["_summary"] = summary

    with open("backtest_results.json", "w") as f:
        json.dump(results, f, indent=2)


if __name__ == "__main__":
    main()
