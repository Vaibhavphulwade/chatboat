import React, { useState } from 'react';
import { ArrowRight, Lock } from 'lucide-react';
import { loginAdmin } from '../services/apiClient';
import { ErrorAlert, LoadingSpinner } from './StatusFeedback';

export default function AdminLoginView({ onLoginSuccess }) {
  const [adminId, setAdminId] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');

    try {
      const result = await loginAdmin({
        email: adminId.trim(),
        password,
      });
      onLoginSuccess(result.session);
    } catch (err) {
      setError(err.message || 'Staff authentication failed. Please verify your email and passcode.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="page-section">
      <div className="container">
        <div className="auth-wrapper panel-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.6rem' }}>
            <span className="brand-mark" aria-hidden="true">
              <Lock size={18} />
            </span>
            <div>
              <h1 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 700 }}>Admin Login</h1>
              <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                Staff &amp; policy maintainers console
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} style={{ marginTop: '1.25rem' }}>
            <div className="form-group">
              <label className="form-label" htmlFor="admin-email">
                Institutional Staff Email
              </label>
              <input
                id="admin-email"
                type="email"
                className="form-input"
                placeholder="registrar-admin@university.edu"
                value={adminId}
                onChange={(e) => {
                  setAdminId(e.target.value);
                  if (error) setError('');
                }}
                disabled={loading}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="admin-password">
                SSO / Admin Passcode
              </label>
              <input
                id="admin-password"
                type="password"
                className="form-input"
                placeholder="Enter your staff passcode"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError('');
                }}
                disabled={loading}
                required
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%' }}
              disabled={loading}
            >
              {loading ? (
                <LoadingSpinner inline size="sm" label="Verifying staff JWT..." />
              ) : (
                <>
                  Sign In to Admin Workspace
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          <ErrorAlert
            title="Staff sign-in failed"
            message={error}
            onDismiss={() => setError('')}
          />
        </div>
      </div>
    </section>
  );
}
