import { useEffect, useState, useCallback } from 'react';
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
} from 'chart.js';
import { Pie } from 'react-chartjs-2';

ChartJS.register(ArcElement, Tooltip, Legend);

const PALETTE = [
  '#6366f1', '#f59e0b', '#10b981', '#ef4444',
  '#3b82f6', '#ec4899', '#14b8a6', '#f97316', '#8b5cf6',
];

const MONTHS = [
  { value: '01', label: 'January' },
  { value: '02', label: 'February' },
  { value: '03', label: 'March' },
  { value: '04', label: 'April' },
  { value: '05', label: 'May' },
  { value: '06', label: 'June' },
  { value: '07', label: 'July' },
  { value: '08', label: 'August' },
  { value: '09', label: 'September' },
  { value: '10', label: 'October' },
  { value: '11', label: 'November' },
  { value: '12', label: 'December' },
];

const currentYear  = String(new Date().getFullYear());
const currentMonth = String(new Date().getMonth() + 1).padStart(2, '0');

export default function ExpenseSummary() {
  const [view,      setView]      = useState('table');   // 'table' | 'chart'
  const [filterBy,  setFilterBy]  = useState('month');   // 'month' | 'year'
  const [year,      setYear]      = useState(currentYear);
  const [month,     setMonth]     = useState(currentMonth);
  const [years,     setYears]     = useState([currentYear]);
  const [expenses,  setExpenses]  = useState([]);
  const [summary,   setSummary]   = useState([]);
  const [loading,   setLoading]   = useState(false);

  // Fetch available years from DB
  useEffect(() => {
    fetch('/api/expenses/years')
      .then(r => r.json())
      .then(data => {
        const list = data.length ? data : [currentYear];
        setYears(list);
        if (!list.includes(year)) setYear(list[0]);
      })
      .catch(() => {});
  }, []);

  const buildQuery = useCallback(() => {
    const base = `/api/expenses`;
    const q    = filterBy === 'month'
      ? `?year=${year}&month=${month}`
      : `?year=${year}`;
    return { expUrl: base + q, sumUrl: base + '/summary' + q };
  }, [filterBy, year, month]);

  const loadData = useCallback(async () => {
    setLoading(true);
    const { expUrl, sumUrl } = buildQuery();
    try {
      const [expRes, sumRes] = await Promise.all([
        fetch(expUrl),
        fetch(sumUrl),
      ]);
      const [expData, sumData] = await Promise.all([
        expRes.json(),
        sumRes.json(),
      ]);
      setExpenses(expData);
      setSummary(sumData);
    } catch {
      // silently ignore fetch errors
    } finally {
      setLoading(false);
    }
  }, [buildQuery]);

  useEffect(() => { loadData(); }, [loadData]);

  const grandTotal = summary.reduce((s, r) => s + r.total, 0);

  const pieData = {
    labels: summary.map(r => r.category),
    datasets: [{
      data: summary.map(r => r.total),
      backgroundColor: summary.map((_, i) => PALETTE[i % PALETTE.length]),
      borderWidth: 2,
      borderColor: '#fff',
    }],
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this expense?')) return;
    await fetch(`/api/expenses/${id}`, { method: 'DELETE' });
    loadData();
  };

  const periodLabel = filterBy === 'month'
    ? `${MONTHS.find(m => m.value === month)?.label} ${year}`
    : year;

  return (
    <div className="card">
      <h2 className="card-title">📊 Expense Summary</h2>

      {/* ── Filter bar ── */}
      <div className="filter-bar">
        <div className="filter-group">
          <label>View by</label>
          <div className="toggle-group">
            <button
              className={`toggle-btn ${filterBy === 'month' ? 'active' : ''}`}
              onClick={() => setFilterBy('month')}
            >
              Month
            </button>
            <button
              className={`toggle-btn ${filterBy === 'year' ? 'active' : ''}`}
              onClick={() => setFilterBy('year')}
            >
              Year
            </button>
          </div>
        </div>

        <div className="filter-group">
          <label htmlFor="year-sel">Year</label>
          <select
            id="year-sel"
            value={year}
            onChange={e => setYear(e.target.value)}
          >
            {years.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>

        {filterBy === 'month' && (
          <div className="filter-group">
            <label htmlFor="month-sel">Month</label>
            <select
              id="month-sel"
              value={month}
              onChange={e => setMonth(e.target.value)}
            >
              {MONTHS.map(m => (
                <option key={m.value} value={m.value}>{m.label}</option>
              ))}
            </select>
          </div>
        )}

        {/* Table / Chart toggle */}
        <div className="filter-group ml-auto">
          <label>Display</label>
          <div className="toggle-group">
            <button
              className={`toggle-btn ${view === 'table' ? 'active' : ''}`}
              onClick={() => setView('table')}
            >
              Table
            </button>
            <button
              className={`toggle-btn ${view === 'chart' ? 'active' : ''}`}
              onClick={() => setView('chart')}
            >
              Pie Chart
            </button>
          </div>
        </div>
      </div>

      {loading && <p className="loading-text">Loading…</p>}

      {!loading && expenses.length === 0 && (
        <p className="empty-text">No expenses found for {periodLabel}.</p>
      )}

      {!loading && expenses.length > 0 && (
        <>
          <div className="period-label">
            <span>Showing data for <strong>{periodLabel}</strong></span>
            <span>Total: <strong>₹{grandTotal.toFixed(2)}</strong></span>
          </div>

          {/* ── TABLE VIEW ── */}
          {view === 'table' && (
            <div className="table-wrapper">
              <table className="expense-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Description</th>
                    <th>Category</th>
                    <th className="text-right">Amount (₹)</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {expenses.map(exp => (
                    <tr key={exp.id}>
                      <td>{exp.date}</td>
                      <td>{exp.description}</td>
                      <td>
                        <span className="badge">{exp.category}</span>
                      </td>
                      <td className="text-right">{Number(exp.amount).toFixed(2)}</td>
                      <td className="text-center">
                        <button
                          className="btn-icon btn-delete"
                          onClick={() => handleDelete(exp.id)}
                          title="Delete"
                        >
                          ✕
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={3} className="tfoot-label">Total</td>
                    <td className="text-right tfoot-total">
                      ₹{grandTotal.toFixed(2)}
                    </td>
                    <td />
                  </tr>
                </tfoot>
              </table>

              {/* Category breakdown below table */}
              <h3 className="section-sub">By Category</h3>
              <table className="expense-table">
                <thead>
                  <tr>
                    <th>Category</th>
                    <th className="text-right">Total (₹)</th>
                    <th className="text-right">Share</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.map(row => (
                    <tr key={row.category}>
                      <td><span className="badge">{row.category}</span></td>
                      <td className="text-right">{row.total.toFixed(2)}</td>
                      <td className="text-right">
                        {grandTotal > 0
                          ? ((row.total / grandTotal) * 100).toFixed(1)
                          : 0}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* ── PIE CHART VIEW ── */}
          {view === 'chart' && (
            <div className="chart-container">
              <Pie
                data={pieData}
                options={{
                  responsive: true,
                  plugins: {
                    legend: { position: 'right' },
                    tooltip: {
                      callbacks: {
                        label: (ctx) => {
                          const val   = ctx.parsed;
                          const pct   = grandTotal > 0
                            ? ((val / grandTotal) * 100).toFixed(1)
                            : 0;
                          return ` ₹${val.toFixed(2)} (${pct}%)`;
                        },
                      },
                    },
                  },
                }}
              />
              <div className="chart-legend-list">
                {summary.map((row, i) => (
                  <div key={row.category} className="chart-legend-item">
                    <span
                      className="legend-dot"
                      style={{ background: PALETTE[i % PALETTE.length] }}
                    />
                    <span className="legend-cat">{row.category}</span>
                    <span className="legend-val">₹{row.total.toFixed(2)}</span>
                    <span className="legend-pct">
                      {grandTotal > 0
                        ? ((row.total / grandTotal) * 100).toFixed(1)
                        : 0}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
