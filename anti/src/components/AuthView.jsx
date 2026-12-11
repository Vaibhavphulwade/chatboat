import React, { useEffect, useState } from 'react';
import { CheckCircle2, UserCheck } from 'lucide-react';
import { loginStudent, registerStudent } from '../services/apiClient';
import { ErrorAlert, LoadingSpinner } from './StatusFeedback';

export default function AuthView({ initialMode = 'signin', onAuthSuccess, onSuccessNavigate }) {
  const [mode, setMode] = useState(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    setMode(initialMode);
    setError('');
    setSuccessMsg('');
  }, [initialMode]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    setSuccessMsg('');

    try {
      if (mode === 'create') {
        const result = await registerStudent({ fullName, email, password });
        if (result.token && onAuthSuccess) {
          onAuthSuccess(result.session);
        }
        setSuccessMsg(
          result.token
            ? `Account created & authenticated as ${result.session.email}`
            : `Account created for ${email}. You can now sign in.`
        );
      } else {
        const result = await loginStudent({ email, password });
        if (onAuthSuccess) {
          onAuthSuccess(result.session);
        }
        setSuccessMsg(`Signed in as ${result.session.email}. JWT stored securely.`);
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="page-section">
      <div className="container">
        <div className="auth-wrapper panel-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '1rem' }}>
            <span className="brand-mark" aria-hidden="true">
              <UserCheck size={18} />
            </span>
            <div>
              <h1 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 700 }}>
                {mode === 'create' ? 'Create Student Account' : 'Sign In to CampusMate'}
              </h1>
              <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                Authenticate via FastAPI to unlock verified chat &amp; ticket tracking
              </p>
            </div>
          </div>

          <div className="auth-tabs" role="tablist" aria-label="Authentication Mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signin'}
              className={`auth-tab ${mode === 'signin' ? 'active' : ''}`}
              onClick={() => {
                setMode('signin');
                setError('');
                setSuccessMsg('');
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'create'}
              className={`auth-tab ${mode === 'create' ? 'active' : ''}`}
              onClick={() => {
                setMode('create');
                setError('');
                setSuccessMsg('');
              }}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            {mode === 'create' && (
              <div className="form-group">
                <label className="form-label" htmlFor="student-name">
                  Full Name
                </label>
                <input
                  id="student-name"
                  type="text"
                  className="form-input"
                  placeholder="Alex Rivera"
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    if (error) setError('');
                  }}
                  disabled={loading}
                  required
                />
              </div>
            )}

            <div className="form-group">
              <label className="form-label" htmlFor="student-email">
                University Email (.edu)
              </label>
              <input
                id="student-email"
                type="email"
                className="form-input"
                placeholder="arivera@university.edu"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError('');
                }}
                disabled={loading}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="student-password">
                Password
              </label>
              <input
                id="student-password"
                type="password"
                className="form-input"
                placeholder="Enter your password"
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
                <LoadingSpinner
                  inline
                  size="sm"
                  label={mode === 'create' ? 'Creating account...' : 'Signing in...'}
                />
              ) : mode === 'create' ? (
                'Create Account'
              ) : (
                'Sign In'
              )}
            </button>
          </form>

          <ErrorAlert
            title={mode === 'create' ? 'Registration failed' : 'Sign in failed'}
            message={error}
            onDismiss={() => setError('')}
          />

          {successMsg && (
            <div className="notice-banner" role="status" style={{ justifyContent: 'space-between' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
                <CheckCircle2 size={17} />
                {successMsg}
              </span>
              <button
                type="button"
                onClick={onSuccessNavigate}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#a3e635',
                  fontWeight: 700,
                  textDecoration: 'underline',
                  padding: 0,
                }}
              >
                Open Workspace
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
