import mongoose from "mongoose";

const recordSchema = new mongoose.Schema({
  date: { type: Date, required: true },
  productId: { type: String, required: true },
  productName: { type: String, required: true },
  region: { type: String, required: true },
  unitsSold: { type: Number, required: true },
  revenue: { type: Number, required: true },
}, { timestamps: true });

// Compound index supporting the common query patterns: filter by product/date
// range, sort by date. This is the index the pagination benchmark measures.
recordSchema.index({ productId: 1, date: -1 });
recordSchema.index({ date: -1 });

export default mongoose.model("Record", recordSchema);
