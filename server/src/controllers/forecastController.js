import asyncHandler from "express-async-handler";

const FORECAST_SERVICE_URL = process.env.FORECAST_SERVICE_URL || "http://localhost:8100";

// GET /api/forecast/:productId
export const getForecast = asyncHandler(async (req, res) => {
  const upstream = await fetch(`${FORECAST_SERVICE_URL}/forecast/${encodeURIComponent(req.params.productId)}`);
  const body = await upstream.json();
  if (!upstream.ok) return res.status(upstream.status).json(body);
  res.json(body);
});
