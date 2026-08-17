import { useEffect, useState } from "react";
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  Legend, ResponsiveContainer,
} from "recharts";
import api from "../api";
import { useAuth } from "../context/AuthContext";

const PRODUCTS = [
  { id: "sku-101", name: "Wireless Mouse" },
  { id: "sku-102", name: "Mechanical Keyboard" },
  { id: "sku-103", name: "USB-C Hub" },
  { id: "sku-104", name: "Webcam 1080p" },
  { id: "sku-105", name: "Laptop Stand" },
];

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const [daily, setDaily] = useState([]);
  const [byProduct, setByProduct] = useState([]);
  const [forecastProduct, setForecastProduct] = useState(PRODUCTS[0].id);
  const [forecastData, setForecastData] = useState([]);
  const [forecastMethod, setForecastMethod] = useState("");
  const [records, setRecords] = useState({ items: [], page: 1, totalPages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [newRecord, setNewRecord] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/summary/daily").then((r) => setDaily(r.data.slice(-30)));
    api.get("/summary/by-product").then((r) => setByProduct(r.data));
  }, []);

  useEffect(() => {
    api.get(`/forecast/${forecastProduct}`).then((r) => {
      const hist = Object.entries(r.data.history).slice(-21).map(([date, units]) => ({ date, actual: units }));
      const fut = Object.entries(r.data.forecast).map(([date, units]) => ({ date, forecast: units }));
      setForecastData([...hist, ...fut]);
      setForecastMethod(r.data.method);
    }).catch(() => setForecastData([]));
  }, [forecastProduct]);

  useEffect(() => {
    api.get(`/records?page=${page}&limit=10`).then((r) => setRecords(r.data));
  }, [page]);

  async function handleDelete(id) {
    await api.delete(`/records/${id}`);
    api.get(`/records?page=${page}&limit=10`).then((r) => setRecords(r.data));
  }

  async function handleAdd(e) {
    e.preventDefault();
    setError("");
    try {
      const product = PRODUCTS.find((p) => p.id === newRecord.productId);
      await api.post("/records", { ...newRecord, productName: product.name });
      setNewRecord(null);
      api.get(`/records?page=1&limit=10`).then((r) => setRecords(r.data));
      setPage(1);
    } catch (err) {
      setError(err.response?.data?.error || "Failed to add record");
    }
  }

  return (
    <div className="dashboard">
      <header>
        <h1>Ops Analytics Dashboard</h1>
        <div className="userbox">
          <span>{user.name} ({user.role})</span>
          <button onClick={logout}>Logout</button>
        </div>
      </header>

      <section className="charts-row">
        <div className="card">
          <h2>Daily units &amp; revenue (last 30 days)</h2>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={daily}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} />
              <YAxis yAxisId="left" />
              <YAxis yAxisId="right" orientation="right" />
              <Tooltip />
              <Legend />
              <Line yAxisId="left" type="monotone" dataKey="totalUnits" stroke="#2563eb" name="Units" dot={false} />
              <Line yAxisId="right" type="monotone" dataKey="totalRevenue" stroke="#16a34a" name="Revenue ($)" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h2>Revenue by product</h2>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={byProduct}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="productName" tick={{ fontSize: 10 }} />
              <YAxis />
              <Tooltip />
              <Bar dataKey="totalRevenue" fill="#7c3aed" name="Revenue ($)" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="card">
        <div className="card-header">
          <h2>7-day demand forecast</h2>
          <select value={forecastProduct} onChange={(e) => setForecastProduct(e.target.value)}>
            {PRODUCTS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <p className="muted small">{forecastMethod}</p>
        <ResponsiveContainer width="100%" height={260}>
          <LineChart data={forecastData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" tick={{ fontSize: 10 }} />
            <YAxis />
            <Tooltip />
            <Legend />
            <Line type="monotone" dataKey="actual" stroke="#2563eb" name="Actual units" dot={false} />
            <Line type="monotone" dataKey="forecast" stroke="#dc2626" strokeDasharray="5 5" name="Forecast" dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </section>

      <section className="card">
        <div className="card-header">
          <h2>Records ({records.total.toLocaleString()} total)</h2>
          {user.role === "admin" && (
            <button onClick={() => setNewRecord({ date: "", productId: PRODUCTS[0].id, region: "North America", unitsSold: 0, revenue: 0 })}>
              + Add record
            </button>
          )}
        </div>

        {newRecord && (
          <form className="inline-form" onSubmit={handleAdd}>
            <input type="date" required value={newRecord.date}
                   onChange={(e) => setNewRecord({ ...newRecord, date: e.target.value })} />
            <select value={newRecord.productId}
                    onChange={(e) => setNewRecord({ ...newRecord, productId: e.target.value })}>
              {PRODUCTS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <input placeholder="Region" required value={newRecord.region}
                   onChange={(e) => setNewRecord({ ...newRecord, region: e.target.value })} />
            <input type="number" placeholder="Units" required value={newRecord.unitsSold}
                   onChange={(e) => setNewRecord({ ...newRecord, unitsSold: Number(e.target.value) })} />
            <input type="number" placeholder="Revenue" required value={newRecord.revenue}
                   onChange={(e) => setNewRecord({ ...newRecord, revenue: Number(e.target.value) })} />
            <button type="submit">Save</button>
            <button type="button" onClick={() => setNewRecord(null)}>Cancel</button>
          </form>
        )}
        {error && <p className="error">{error}</p>}

        <table>
          <thead>
            <tr>
              <th>Date</th><th>Product</th><th>Region</th><th>Units</th><th>Revenue</th>
              {user.role === "admin" && <th></th>}
            </tr>
          </thead>
          <tbody>
            {records.items.map((r) => (
              <tr key={r._id}>
                <td>{new Date(r.date).toLocaleDateString()}</td>
                <td>{r.productName}</td>
                <td>{r.region}</td>
                <td>{r.unitsSold}</td>
                <td>${r.revenue.toFixed(2)}</td>
                {user.role === "admin" && (
                  <td><button className="link" onClick={() => handleDelete(r._id)}>Delete</button></td>
                )}
              </tr>
            ))}
          </tbody>
        </table>

        <div className="pagination">
          <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Prev</button>
          <span>Page {records.page} of {records.totalPages}</span>
          <button disabled={page >= records.totalPages} onClick={() => setPage((p) => p + 1)}>Next</button>
        </div>
      </section>
    </div>
  );
}
