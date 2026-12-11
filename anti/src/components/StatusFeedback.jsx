import React, { useEffect, useState } from 'react';
import { AlertCircle, RefreshCw, X } from 'lucide-react';

export function LoadingSpinner({ label = 'Loading...', size = 'md', inline = false }) {
  return (
    <div
      className={`loading-spinner-wrap ${inline ? 'inline' : 'block'}`}
      role="status"
      aria-live="polite"
    >
      <span className={`spinner-ring spinner-${size}`} aria-hidden="true" />
      {label && <span className="spinner-label">{label}</span>}
    </div>
  );
}

export function ErrorAlert({
  title = 'Request failed',
  message,
  onRetry,
  onDismiss,
  autoDismissMs = 5000,
}) {
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!message || !onDismiss || !autoDismissMs || autoDismissMs <= 0 || paused) {
      return undefined;
    }

    const timer = window.setTimeout(() => {
      onDismiss();
    }, autoDismissMs);

    return () => window.clearTimeout(timer);
  }, [message, onDismiss, autoDismissMs, paused]);

  if (!message) return null;

  return (
    <div
      className="error-alert"
      role="alert"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="error-alert-body">
        <AlertCircle size={18} className="error-alert-icon" aria-hidden="true" />
        <div className="error-alert-text">
          <div className="error-alert-title">{title}</div>
          <div className="error-alert-message">{message}</div>
        </div>
      </div>

      <div className="error-alert-actions">
        {onRetry && (
          <button type="button" className="error-retry-btn" onClick={onRetry}>
            <RefreshCw size={13} />
            Retry
          </button>
        )}
        {onDismiss && (
          <button
            type="button"
            className="error-dismiss-btn"
            onClick={onDismiss}
            aria-label="Dismiss error"
          >
            <X size={15} />
          </button>
        )}
      </div>

      {onDismiss && autoDismissMs > 0 && (
        <span
          key={`${message}-${paused ? 'paused' : 'running'}`}
          className={`error-alert-progress ${paused ? 'paused' : ''}`}
          style={{ animationDuration: `${autoDismissMs}ms` }}
          aria-hidden="true"
        />
      )}
    </div>
  );
}
