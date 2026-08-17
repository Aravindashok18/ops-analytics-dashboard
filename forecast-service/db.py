import os

import pandas as pd
from dotenv import load_dotenv
from pymongo import MongoClient

load_dotenv()

MONGODB_URI = os.getenv("MONGODB_URI", "mongodb://127.0.0.1:27117/ops_analytics")


def get_db():
    client = MongoClient(MONGODB_URI)
    return client.get_default_database()


def load_daily_series(product_id: str) -> pd.Series:
    """Total units sold per day for a product, summed across regions."""
    db = get_db()
    cursor = db.records.aggregate([
        {"$match": {"productId": product_id}},
        {"$group": {"_id": {"$dateToString": {"format": "%Y-%m-%d", "date": "$date"}},
                     "totalUnits": {"$sum": "$unitsSold"}}},
        {"$sort": {"_id": 1}},
    ])
    rows = list(cursor)
    if not rows:
        return pd.Series(dtype=float)

    df = pd.DataFrame(rows)
    df["_id"] = pd.to_datetime(df["_id"])
    series = df.set_index("_id")["totalUnits"].astype(float)
    series.index.name = "date"
    series = series.asfreq("D").interpolate()
    return series


def list_product_ids():
    db = get_db()
    return sorted(db.records.distinct("productId"))
