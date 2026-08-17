/**
 * Real benchmark comparing the "baseline" query pattern (no index, fetch
 * every record, sort in memory) against the "optimized" pattern this app
 * actually uses (indexed sort field + server-side pagination via skip/limit).
 *
 * This measures MongoDB query execution time, not full HTTP page load —
 * that's the part indexing/pagination actually affects, and it's the part
 * that's fairly measurable here. Run against the same seeded dataset both
 * ways so the comparison is apples-to-apples.
 *
 * Run: node scripts/benchmark.js
 */
import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../src/config/db.js";
import Record from "../src/models/Record.js";

const RUNS = 30;

async function timeIt(fn, runs = RUNS) {
  const times = [];
  await fn(); // warm up
  for (let i = 0; i < runs; i++) {
    const t0 = process.hrtime.bigint();
    await fn();
    const t1 = process.hrtime.bigint();
    times.push(Number(t1 - t0) / 1e6); // ms
  }
  times.sort((a, b) => a - b);
  const mean = times.reduce((a, b) => a + b, 0) / times.length;
  const median = times[Math.floor(times.length / 2)];
  return { mean, median, min: times[0], max: times[times.length - 1] };
}

async function main() {
  await connectDB(process.env.MONGODB_URI);
  const total = await Record.countDocuments();
  console.log(`Benchmarking against ${total} seeded records\n`);

  // --- Baseline: no index on the sort field, fetch every matching record ---
  await Record.collection.dropIndexes();
  const baseline = await timeIt(() =>
    Record.find({}).sort({ date: -1 }).lean()
  );
  console.log("Baseline (no index, fetch all, in-memory sort):");
  console.log(`  mean=${baseline.mean.toFixed(2)}ms median=${baseline.median.toFixed(2)}ms `
    + `min=${baseline.min.toFixed(2)}ms max=${baseline.max.toFixed(2)}ms`);

  // --- Optimized: real indexes + server-side pagination (25/page, as the UI uses) ---
  await Record.collection.createIndex({ productId: 1, date: -1 });
  await Record.collection.createIndex({ date: -1 });
  const optimized = await timeIt(() =>
    Record.find({}).sort({ date: -1 }).limit(25).lean()
  );
  console.log("\nOptimized (indexed sort + paginated, 25/page):");
  console.log(`  mean=${optimized.mean.toFixed(2)}ms median=${optimized.median.toFixed(2)}ms `
    + `min=${optimized.min.toFixed(2)}ms max=${optimized.max.toFixed(2)}ms`);

  const pctReduction = ((baseline.mean - optimized.mean) / baseline.mean) * 100;
  console.log(`\nMean query time reduced by ${pctReduction.toFixed(1)}% `
    + `(${baseline.mean.toFixed(2)}ms -> ${optimized.mean.toFixed(2)}ms)`);

  const fs = await import("fs");
  fs.writeFileSync("benchmark_results.json", JSON.stringify({
    totalRecords: total, runs: RUNS, baseline, optimized, pctReduction,
    note: "Measures MongoDB query execution time only (indexed+paginated vs unindexed+unpaginated), not full browser page load.",
  }, null, 2));

  await mongoose.disconnect();
}

main().catch((err) => { console.error(err); process.exit(1); });
