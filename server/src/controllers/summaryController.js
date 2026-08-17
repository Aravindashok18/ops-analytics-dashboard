import asyncHandler from "express-async-handler";
import Record from "../models/Record.js";

// GET /api/summary/daily?from=&to=
export const dailySummary = asyncHandler(async (req, res) => {
  const match = {};
  if (req.query.from || req.query.to) {
    match.date = {};
    if (req.query.from) match.date.$gte = new Date(req.query.from);
    if (req.query.to) match.date.$lte = new Date(req.query.to);
  }

  const rows = await Record.aggregate([
    { $match: match },
    { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$date" } },
                totalUnits: { $sum: "$unitsSold" }, totalRevenue: { $sum: "$revenue" } } },
    { $sort: { _id: 1 } },
  ]);

  res.json(rows.map(r => ({ date: r._id, totalUnits: r.totalUnits, totalRevenue: r.totalRevenue })));
});

// GET /api/summary/by-product
export const byProductSummary = asyncHandler(async (req, res) => {
  const rows = await Record.aggregate([
    { $group: { _id: { productId: "$productId", productName: "$productName" },
                totalUnits: { $sum: "$unitsSold" }, totalRevenue: { $sum: "$revenue" } } },
    { $sort: { totalRevenue: -1 } },
  ]);
  res.json(rows.map(r => ({ productId: r._id.productId, productName: r._id.productName,
                             totalUnits: r.totalUnits, totalRevenue: r.totalRevenue })));
});

// GET /api/summary/by-region
export const byRegionSummary = asyncHandler(async (req, res) => {
  const rows = await Record.aggregate([
    { $group: { _id: "$region", totalUnits: { $sum: "$unitsSold" }, totalRevenue: { $sum: "$revenue" } } },
    { $sort: { totalRevenue: -1 } },
  ]);
  res.json(rows.map(r => ({ region: r._id, totalUnits: r.totalUnits, totalRevenue: r.totalRevenue })));
});
