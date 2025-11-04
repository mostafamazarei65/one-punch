import React, { useState, useEffect } from 'react';
import { checkHealth } from '../services/api';
import './Dashboard.css';

const trimProtocol = (value) => {
  if (!value) return '';
  return value.endsWith(':') ? value.slice(0, -1) : value;
};

const buildDashboardURL = () => {
  if (process.env.REACT_APP_DASHBOARD_URL) {
    return process.env.REACT_APP_DASHBOARD_URL;
  }

  if (typeof window === 'undefined') {
    return '';
  }

  const protocol = trimProtocol(process.env.REACT_APP_DASHBOARD_PROTOCOL || window.location.protocol);
  const host = process.env.REACT_APP_DASHBOARD_HOST || window.location.hostname;
  const port = process.env.REACT_APP_DASHBOARD_PORT || '5665';

  if (!port || port === '80' || port === '443') {
    return `${protocol}://${host}`;
  }

  return `${protocol}://${host}:${port}`;
};

const Dashboard = () => {
  const [health, setHealth] = useState(null);
  const [dashboardURL, setDashboardURL] = useState(buildDashboardURL);

  useEffect(() => {
    loadHealth();
  }, []);

  const loadHealth = async () => {
    try {
      const data = await checkHealth();
      setHealth(data);
      if (data.dashboard_url) {
        setDashboardURL(data.dashboard_url);
      }
    } catch (err) {
      console.error('Failed to load health:', err);
    }
  };

  return (
    <div className="dashboard-page">
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Live Dashboard</h2>
          <button className="btn btn-secondary" onClick={loadHealth}>
            🔄 Refresh
          </button>
        </div>

        <div className="dashboard-info">
          <div className="alert alert-info">
            <h3>📊 k6 Dashboard</h3>
            <p>
              When a test is running, the k6 dashboard will be available at:
              <br />
              <a href={dashboardURL} target="_blank" rel="noopener noreferrer" className="dashboard-link">
                {dashboardURL}
              </a>
            </p>
            <p style={{ marginTop: '1rem' }}>
              The dashboard provides real-time metrics including:
            </p>
            <ul>
              <li>Request rate (RPS)</li>
              <li>Response time (avg, p95, p99)</li>
              <li>Error rate</li>
              <li>Active virtual users</li>
              <li>Custom metrics</li>
            </ul>
          </div>

          {health && (
            <div className="health-status">
              <h3>System Health</h3>
              <div className="health-items">
                <div className="health-item">
                  <span className="health-label">Status:</span>
                  <span className={`status-badge status-${health.status === 'healthy' ? 'completed' : 'failed'}`}>
                    {health.status}
                  </span>
                </div>
                <div className="health-item">
                  <span className="health-label">k6 Available:</span>
                  <span className={`status-badge ${health.k6_available ? 'status-completed' : 'status-failed'}`}>
                    {health.k6_available ? 'Yes' : 'No'}
                  </span>
                </div>
                <div className="health-item">
                  <span className="health-label">Last Check:</span>
                  <span className="health-value">
                    {health.timestamp ? new Date(health.timestamp).toLocaleString() : 'N/A'}
                  </span>
                </div>
              </div>
              {health.warning && (
                <div className="alert alert-error" style={{ marginTop: '1rem' }}>
                  <strong>Warning:</strong> {health.warning}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Embedded iframe for dashboard */}
        <div className="dashboard-embed">
          <h3>Embedded Dashboard</h3>
          <p className="embed-note">
            Note: The dashboard will only load when a test is actively running.
          </p>
          <div className="iframe-container">
            <iframe
              src={dashboardURL}
              title="k6 Dashboard"
              className="dashboard-iframe"
              onError={() => console.log('Dashboard not available')}
            />
          </div>
        </div>

        {/* Instructions */}
        <div className="instructions">
          <h3>How to Use</h3>
          <ol>
            <li>Go to the Test Runner tab</li>
            <li>Configure and start a load test</li>
            <li>The dashboard will automatically become available</li>
            <li>Monitor real-time metrics as your test runs</li>
            <li>Access historical data from the Test History tab</li>
          </ol>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
