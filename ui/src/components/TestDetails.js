import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getTestDetails, getTestStatus, stopTest } from '../services/api';
import './TestDetails.css';

const TestDetails = () => {
  const { id } = useParams();
  const [test, setTest] = useState(null);
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadTestData();
    const interval = setInterval(loadStatus, 3000); // Refresh status every 3 seconds
    return () => clearInterval(interval);
  }, [id]);

  const loadTestData = async () => {
    try {
      const testData = await getTestDetails(id);
      setTest(testData);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const loadStatus = async () => {
    try {
      const statusData = await getTestStatus(id);
      setStatus(statusData);
    } catch (err) {
      console.error('Failed to load status:', err);
    }
  };

  const handleStopTest = async () => {
    if (window.confirm('Are you sure you want to stop this test?')) {
      try {
        await stopTest(id);
        loadTestData();
        loadStatus();
      } catch (err) {
        alert('Failed to stop test: ' + err.message);
      }
    }
  };

  if (loading) {
    return (
      <div className="test-details">
        <div className="card">
          <div className="spinner"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="test-details">
        <div className="alert alert-error">
          Error loading test: {error}
          <br />
          <Link to="/history" className="btn btn-secondary" style={{ marginTop: '1rem' }}>
            Back to History
          </Link>
        </div>
      </div>
    );
  }

  const currentStatus = status || test;

  return (
    <div className="test-details">
      {/* Header */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">{test.config.name}</h2>
            <p className="test-id">Test ID: {test.id}</p>
          </div>
          <div className="header-actions">
            {currentStatus.status === 'running' && (
              <>
                <button className="btn btn-danger" onClick={handleStopTest}>
                  ⏹ Stop Test
                </button>
                {test.dashboard_url && (
                  <a
                    href={test.dashboard_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-primary"
                  >
                    📊 Live Dashboard
                  </a>
                )}
              </>
            )}
            <Link to="/history" className="btn btn-secondary">
              ← Back
            </Link>
          </div>
        </div>

        {/* Status Overview */}
        <div className="status-overview">
          <div className="status-item">
            <span className="status-label">Status</span>
            <span className={`status-badge status-${currentStatus.status}`}>
              {currentStatus.status}
            </span>
          </div>
          <div className="status-item">
            <span className="status-label">Type</span>
            <span className="type-badge">{test.config.type}</span>
          </div>
          <div className="status-item">
            <span className="status-label">VUs</span>
            <span className="status-value">{test.config.vus}</span>
          </div>
          <div className="status-item">
            <span className="status-label">Duration</span>
            <span className="status-value">{currentStatus.duration || test.config.duration}</span>
          </div>
        </div>
      </div>

      {/* Metrics */}
      {currentStatus.metrics && (
        <div className="card">
          <h3 className="card-title">Metrics</h3>
          <div className="metrics-grid">
            <div className="metric-card">
              <div className="metric-label">Total Requests</div>
              <div className="metric-value">{currentStatus.metrics.request_count || 0}</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Failed Requests</div>
              <div className="metric-value error">{currentStatus.metrics.failure_count || 0}</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Avg Response Time</div>
              <div className="metric-value">
                {currentStatus.metrics.avg_response_time?.toFixed(2) || 0} ms
              </div>
            </div>
            <div className="metric-card">
              <div className="metric-label">P95 Response Time</div>
              <div className="metric-value">
                {currentStatus.metrics.p95_response_time?.toFixed(2) || 0} ms
              </div>
            </div>
            <div className="metric-card">
              <div className="metric-label">P99 Response Time</div>
              <div className="metric-value">
                {currentStatus.metrics.p99_response_time?.toFixed(2) || 0} ms
              </div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Requests per Second</div>
              <div className="metric-value">{currentStatus.metrics.rps?.toFixed(2) || 0}</div>
            </div>
          </div>
        </div>
      )}

      {/* Configuration */}
      <div className="card">
        <h3 className="card-title">Configuration</h3>
        <div className="config-section">
          <div className="config-item">
            <span className="config-label">Test Type:</span>
            <span className="config-value">{test.config.type}</span>
          </div>
          <div className="config-item">
            <span className="config-label">Duration:</span>
            <span className="config-value">{test.config.duration}</span>
          </div>
          <div className="config-item">
            <span className="config-label">Virtual Users:</span>
            <span className="config-value">{test.config.vus}</span>
          </div>
          {test.config.iterations && (
            <div className="config-item">
              <span className="config-label">Iterations:</span>
              <span className="config-value">{test.config.iterations}</span>
            </div>
          )}
        </div>

        <h4 className="subsection-title">Target Configuration</h4>
        <pre className="config-json">
          {JSON.stringify(test.config.target, null, 2)}
        </pre>

        {test.config.stages && test.config.stages.length > 0 && (
          <>
            <h4 className="subsection-title">Load Stages</h4>
            <div className="stages-list">
              {test.config.stages.map((stage, index) => (
                <div key={index} className="stage-item">
                  Stage {index + 1}: {stage.duration} → {stage.target} VUs
                </div>
              ))}
            </div>
          </>
        )}

        {test.config.thresholds && (
          <>
            <h4 className="subsection-title">Thresholds</h4>
            <pre className="config-json">
              {JSON.stringify(test.config.thresholds, null, 2)}
            </pre>
          </>
        )}
      </div>

      {/* Timeline */}
      <div className="card">
        <h3 className="card-title">Timeline</h3>
        <div className="timeline">
          <div className="timeline-item">
            <div className="timeline-marker"></div>
            <div className="timeline-content">
              <div className="timeline-title">Test Started</div>
              <div className="timeline-time">
                {new Date(test.start_time).toLocaleString()}
              </div>
            </div>
          </div>
          {test.end_time && (
            <div className="timeline-item">
              <div className="timeline-marker"></div>
              <div className="timeline-content">
                <div className="timeline-title">Test Ended</div>
                <div className="timeline-time">
                  {new Date(test.end_time).toLocaleString()}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Error */}
      {test.error && (
        <div className="card">
          <h3 className="card-title error-title">Error</h3>
          <pre className="error-text">{test.error}</pre>
        </div>
      )}
    </div>
  );
};

export default TestDetails;

