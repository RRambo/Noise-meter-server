import React from 'react';
import '../styles/AlertHistory.css';

function AlertHistory({ alerts }) {
  return (
    <section className="alert-history">
      <h2>
        Alerts today <span className="alert-count">{alerts.length}</span>
      </h2>

      {alerts.length === 0 ? (
        <p className="alert-history-empty">None so far.</p>
      ) : (
        <ul>
          {alerts.map((alert) => (
            <li key={alert.timestamp}>
              <time>{alert.time}</time>
              <span className="alert-level">{Math.round(alert.noiseLevel)} dB</span>
              <span className="alert-room">{alert.roomName}, limit {alert.threshold}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default AlertHistory;
