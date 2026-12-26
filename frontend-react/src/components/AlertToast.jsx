import React, { useEffect } from 'react';
import '../styles/AlertToast.css';

function AlertToast({ alert, onClose }) {
  // Auto close after 5 seconds
  useEffect(() => {
    if (alert) {
      const timer = setTimeout(() => {
        onClose();
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [alert, onClose]);

  if (!alert) return null;

  return (
    <div className="alert-toast" role="alert">
      <svg className="alert-bell" viewBox="0 0 48 48" aria-hidden="true">
        <path d="M24 3a4 4 0 0 1 4 4v1.4C34.6 10.2 38 15.6 38 22v9l4.6 5.4A1 1 0 0 1 41.8 38H6.2a1 1 0 0 1-.8-1.6L10 31v-9c0-6.4 3.4-11.8 10-13.6V7a4 4 0 0 1 4-4Z" />
        <path d="M18 40.5h12a6 5.5 0 0 1-12 0Z" />
      </svg>
      <p>
        <strong>{alert.roomName} is too loud</strong> {Math.round(alert.noiseLevel)} dB at {alert.time}
      </p>
      <button type="button" onClick={onClose} aria-label="Close">×</button>
    </div>
  );
}

export default AlertToast;
