import { useState } from 'react';

const CATEGORIES = [
  'Food & Dining',
  'Transport',
  'Shopping',
  'Bills & Utilities',
  'Health & Medical',
  'Entertainment',
  'Education',
  'Travel',
  'Others',
];

const today = () => new Date().toISOString().split('T')[0];

export default function ExpenseForm({ onSaved }) {
  const [form, setForm] = useState({
    description: '',
    amount: '',
    category: '',
    date: today(),
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);

  const validate = () => {
    const e = {};
    if (!form.description.trim()) e.description = 'Description is required.';
    if (!form.amount || isNaN(form.amount) || Number(form.amount) <= 0)
      e.amount = 'Enter a valid positive amount.';
    if (!form.category) e.category = 'Select a category.';
    if (!form.date) e.date = 'Select a date.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSaving(true);
    try {
      const res = await fetch('/api/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description: form.description.trim(),
          amount: parseFloat(form.amount),
          category: form.category,
          date: form.date,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        setErrors({ _server: data.error || 'Server error.' });
        return;
      }

      setForm({ description: '', amount: '', category: '', date: today() });
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
      if (onSaved) onSaved();
    } catch {
      setErrors({ _server: 'Could not reach the server.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card">
      <h2 className="card-title">💸 Add Expense</h2>

      {success && <div className="alert alert-success">Expense saved successfully!</div>}
      {errors._server && <div className="alert alert-error">{errors._server}</div>}

      <form onSubmit={handleSubmit} noValidate>
        {/* Description — full width */}
        <div className="field">
          <label htmlFor="description">Description</label>
          <input
            id="description"
            name="description"
            type="text"
            placeholder="e.g. Lunch at café"
            value={form.description}
            onChange={handleChange}
            className={errors.description ? 'input-error' : ''}
          />
          {errors.description && <span className="field-error">{errors.description}</span>}
        </div>

        {/* 2-col grid: Amount + Category */}
        <div className="form-grid">
          <div className="field">
            <label htmlFor="amount">Amount (₹)</label>
            <input
              id="amount"
              name="amount"
              type="number"
              min="0.01"
              step="0.01"
              placeholder="0.00"
              value={form.amount}
              onChange={handleChange}
              className={errors.amount ? 'input-error' : ''}
            />
            {errors.amount && <span className="field-error">{errors.amount}</span>}
          </div>

          <div className="field">
            <label htmlFor="category">Category</label>
            <select
              id="category"
              name="category"
              value={form.category}
              onChange={handleChange}
              className={errors.category ? 'input-error' : ''}
            >
              <option value="">Select a category</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            {errors.category && <span className="field-error">{errors.category}</span>}
          </div>
        </div>

        {/* Date */}
        <div className="field">
          <label htmlFor="date">Date</label>
          <input
            id="date"
            name="date"
            type="date"
            value={form.date}
            onChange={handleChange}
            className={errors.date ? 'input-error' : ''}
          />
          {errors.date && <span className="field-error">{errors.date}</span>}
        </div>

        <button type="submit" className="btn btn-primary btn-full" disabled={saving}>
          {saving ? 'Saving…' : '+ Add Expense'}
        </button>
      </form>
    </div>
  );
}
