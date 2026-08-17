/**
 * Seeds synthetic (clearly-labeled demo) operations data: daily unit sales
 * and revenue per product/region over the last 180 days, with a trend,
 * weekly seasonality, and noise per product so the forecasting service has
 * a real signal to model. Also creates one admin and one viewer test user.
 *
 * Run: npm run seed
 */
import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { connectDB } from "../config/db.js";
import User from "../models/User.js";
import Record from "../models/Record.js";

const PRODUCTS = [
  { id: "sku-101", name: "Wireless Mouse", basePrice: 18, baseUnits: 40, trendPerDay: 0.05 },
  { id: "sku-102", name: "Mechanical Keyboard", basePrice: 65, baseUnits: 22, trendPerDay: 0.03 },
  { id: "sku-103", name: "USB-C Hub", basePrice: 32, baseUnits: 30, trendPerDay: -0.02 },
  { id: "sku-104", name: "Webcam 1080p", basePrice: 45, baseUnits: 18, trendPerDay: 0.08 },
  { id: "sku-105", name: "Laptop Stand", basePrice: 27, baseUnits: 25, trendPerDay: 0.0 },
];
const REGIONS = ["North America", "Europe", "Asia-Pacific"];
const DAYS = 180;

function seededRandom(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

async function main() {
  await connectDB(process.env.MONGODB_URI);

  await User.deleteMany({});
  await Record.deleteMany({});

  const passwordHash = await bcrypt.hash("password123", 10);
  await User.create([
    { name: "Ops Admin", email: "admin@example.com", passwordHash, role: "admin" },
    { name: "Ops Viewer", email: "viewer@example.com", passwordHash, role: "viewer" },
  ]);

  const rand = seededRandom(42);
  const docs = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (const product of PRODUCTS) {
    for (const region of REGIONS) {
      for (let d = DAYS - 1; d >= 0; d--) {
        const date = new Date(today);
        date.setDate(date.getDate() - d);
        const dayOfWeek = date.getDay();
        const weekendBoost = (dayOfWeek === 0 || dayOfWeek === 6) ? 1.2 : 1.0;
        const trend = product.trendPerDay * (DAYS - d);
        const noise = (rand() - 0.5) * product.baseUnits * 0.3;

        const unitsSold = Math.max(0, Math.round(
          (product.baseUnits + trend) * weekendBoost + noise
        ));
        const revenue = Math.round(unitsSold * product.basePrice * (0.95 + rand() * 0.1) * 100) / 100;

        docs.push({
          date, productId: product.id, productName: product.name,
          region, unitsSold, revenue,
        });
      }
    }
  }

  await Record.insertMany(docs);
  console.log(`Seeded ${docs.length} records across ${PRODUCTS.length} products x ${REGIONS.length} regions x ${DAYS} days`);
  console.log("Test users: admin@example.com / viewer@example.com, password: password123");

  await mongoose.disconnect();
}

main().catch((err) => { console.error(err); process.exit(1); });
