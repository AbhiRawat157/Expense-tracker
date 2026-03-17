import { useState, useEffect } from 'react';
import ExpenseForm    from './components/ExpenseForm';
import ExpenseSummary from './components/ExpenseSummary';

export default function App() {
  const [step,    setStep]    = useState(1);   // 1 = form, 2 = summary
  const [refresh, setRefresh] = useState(0);
  const [isDarkMode, setIsDarkMode] = useState(() => {
    // Check initial user preference
    const saved = localStorage.getItem('theme');
    if (saved) return saved === 'dark';
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDarkMode]);

  const toggleTheme = () => setIsDarkMode(prev => !prev);

  const handleSaved = () => {
    setRefresh(r => r + 1);
  };

  return (
    <div className={`app ${isDarkMode ? 'dark-theme' : ''}`}>
      {/* ── Header ── */}
      <header className="app-header">
        <div className="header-inner">
          <div className="logo">
            <span className="logo-icon">💰</span>
            <span className="logo-text">Expense Tracker</span>
          </div>
          <div className="header-actions">
            <nav className="step-nav">
              <button
                className={`step-btn ${step === 1 ? 'active' : ''}`}
                onClick={() => setStep(1)}
              >
                <span className="step-num">1</span>
                Add Expense
              </button>
              <div className="step-divider" />
              <button
                className={`step-btn ${step === 2 ? 'active' : ''}`}
                onClick={() => setStep(2)}
              >
                <span className="step-num">2</span>
                Summary
              </button>
            </nav>
            <button className="theme-toggle" onClick={toggleTheme} aria-label="Toggle Theme">
              {isDarkMode ? '☀️' : '🌙'}
            </button>
          </div>
        </div>
      </header>

      {/* ── Main ── */}
      <main className="app-main">
        {step === 1 && (
          <ExpenseForm
            onSaved={() => {
              handleSaved();
            }}
          />
        )}
        {step === 2 && <ExpenseSummary key={refresh} />}
      </main>

      {/* ── Floating action buttons ── */}
      {step === 1 && (
        <div className="fab-bar">
          <button className="btn btn-outline" onClick={() => setStep(2)}>
            View Summary →
          </button>
        </div>
      )}
      {step === 2 && (
        <div className="fab-bar">
          <button className="btn btn-outline" onClick={() => setStep(1)}>
            ← Add Expense
          </button>
        </div>
      )}
    </div>
  );
}
