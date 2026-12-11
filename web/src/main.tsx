import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import './index.css';
import LoginPage from './pages/LoginPage';
import HomePage from './pages/HomePage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import { DEMO_IDLE_MINUTES, installDemoApi } from './demoApi';

// Demo build (npm run build:demo): fake API in the browser, hash routing, info bar.
const DEMO = import.meta.env.VITE_DEMO === '1';
if (DEMO) installDemoApi();
const Router = DEMO ? HashRouter : BrowserRouter;

function DemoBar() {
  return (
    <aside className="demo-bar" aria-label="About this demo">
      <strong>Demo</strong> — runs in your browser, no real server. Try <code>alice_test</code> /{' '}
      <code>Sunny-Day-2026</code>. Without Remember me, the session expires after {DEMO_IDLE_MINUTES} idle
      minutes here (30 in the real app).
    </aside>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Router>
      {DEMO && <DemoBar />}
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/home" element={<HomePage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </Router>
  </StrictMode>,
);
