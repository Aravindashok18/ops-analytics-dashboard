import numpy as np
import pandas as pd
from statsmodels.tsa.holtwinters import ExponentialSmoothing

HORIZON = 7
SEASONAL_PERIOD = 7


def fit_and_forecast(series: pd.Series, horizon: int = HORIZON):
    """Holt-Winters exponential smoothing with weekly (period=7) seasonality
    and an additive trend. Returns a forecast Series indexed by future dates.
    Falls back to a seasonal-naive forecast if there isn't enough history
    for Holt-Winters to fit (needs >= 2 full seasonal cycles).
    """
    if len(series) < 2 * SEASONAL_PERIOD:
        last_cycle = series[-SEASONAL_PERIOD:]
        future_index = pd.date_range(series.index[-1] + pd.Timedelta(days=1), periods=horizon, freq="D")
        values = [last_cycle.iloc[i % len(last_cycle)] for i in range(horizon)]
        return pd.Series(values, index=future_index)

    model = ExponentialSmoothing(
        series, trend="add", seasonal="add", seasonal_periods=SEASONAL_PERIOD,
        initialization_method="estimated",
    ).fit()
    forecast = model.forecast(horizon)
    return forecast.clip(lower=0)


def backtest(series: pd.Series, horizon: int = HORIZON):
    """Hold out the last `horizon` real days, fit on the rest, forecast them,
    and compare against the real values that were actually observed."""
    if len(series) < 3 * SEASONAL_PERIOD:
        return None

    train, test = series[:-horizon], series[-horizon:]
    pred = fit_and_forecast(train, horizon)
    pred = pred.values[:len(test)]
    actual = test.values

    mae = float(np.mean(np.abs(pred - actual)))
    denom = np.where(actual == 0, 1, actual)
    mape = float(np.mean(np.abs((pred - actual) / denom)) * 100)
    return {"mae": mae, "mape_pct": mape, "n_test_days": len(test),
            "actual": actual.tolist(), "predicted": pred.tolist()}
