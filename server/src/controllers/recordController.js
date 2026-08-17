import asyncHandler from "express-async-handler";
import Record from "../models/Record.js";

// GET /api/records?page=1&limit=25&productId=&region=&from=&to=
export const listRecords = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(200, Math.max(1, parseInt(req.query.limit) || 25));

  const filter = {};
  if (req.query.productId) filter.productId = req.query.productId;
  if (req.query.region) filter.region = req.query.region;
  if (req.query.from || req.query.to) {
    filter.date = {};
    if (req.query.from) filter.date.$gte = new Date(req.query.from);
    if (req.query.to) filter.date.$lte = new Date(req.query.to);
  }

  const [items, total] = await Promise.all([
    Record.find(filter).sort({ date: -1 }).skip((page - 1) * limit).limit(limit),
    Record.countDocuments(filter),
  ]);

  res.json({ items, page, limit, total, totalPages: Math.ceil(total / limit) });
});

// GET /api/records/:id
export const getRecord = asyncHandler(async (req, res) => {
  const record = await Record.findById(req.params.id);
  if (!record) return res.status(404).json({ error: "Record not found" });
  res.json(record);
});

// POST /api/records
export const createRecord = asyncHandler(async (req, res) => {
  const record = await Record.create(req.body);
  res.status(201).json(record);
});

// PUT /api/records/:id
export const updateRecord = asyncHandler(async (req, res) => {
  const record = await Record.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!record) return res.status(404).json({ error: "Record not found" });
  res.json(record);
});

// DELETE /api/records/:id
export const deleteRecord = asyncHandler(async (req, res) => {
  const record = await Record.findByIdAndDelete(req.params.id);
  if (!record) return res.status(404).json({ error: "Record not found" });
  res.json({ deleted: true });
});
