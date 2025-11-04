import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { listTests, stopTest } from '../services/api';
import './TestHistory.css';

const TestHistory = () => {
  const [tests, setTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    loadTests();
    const interval = setInterval(loadTests, 5000); // Refresh every 5 seconds
    return () => clearInterval(interval);
  }, []);

  const loadTests = async () => {
    try {
      const response = await listTests();
      setTests(response.tests || []);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleStopTest = async (testId) => {
    if (window.confirm('Are you sure you want to stop this test?')) {
      try {
        await stopTest(testId);
        loadTests();
      } catch (err) {
        alert('Failed to stop test: ' + err.message);
      }
    }
  };

  const getFilteredTests = () => {
    if (filter === 'all') return tests;
    return tests.filter(test => test.status === filter);
  };

  const formatDuration = (startTime, endTime) => {
    const start = new Date(startTime);
    const end = endTime ? new Date(endTime) : new Date();
    const diffMs = end - start;
    const diffSecs = Math.floor(diffMs / 1000);
    const mins = Math.floor(diffSecs / 60);
    const secs = diffSecs % 60;
    return `${mins}m ${secs}s`;
  };

  if (loading) {
    return (
      <div className="test-history">
        <div className="card">
          <div className="spinner"></div>
          <p style={{ textAlign: 'center', marginTop: '1rem' }}>Loading tests...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="test-history">
        <div className="alert alert-error">Error loading tests: {error}</div>
      </div>
    );
  }

  const filteredTests = getFilteredTests();

  return (
    <div className="test-history">
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Test History</h2>
          <button className="btn btn-secondary" onClick={loadTests}>
            🔄 Refresh
          </button>
        </div>

        {/* Filters */}
        <div className="filter-bar">
          <button
            className={`filter-btn ${filter === 'all' ? 'active' : ''}`}
            onClick={() => setFilter('all')}
          >
            All ({tests.length})
          </button>
          <button
            className={`filter-btn ${filter === 'running' ? 'active' : ''}`}
            onClick={() => setFilter('running')}
          >
            Running ({tests.filter(t => t.status === 'running').length})
          </button>
          <button
            className={`filter-btn ${filter === 'completed' ? 'active' : ''}`}
            onClick={() => setFilter('completed')}
          >
            Completed ({tests.filter(t => t.status === 'completed').length})
          </button>
          <button
            className={`filter-btn ${filter === 'failed' ? 'active' : ''}`}
            onClick={() => setFilter('failed')}
          >
            Failed ({tests.filter(t => t.status === 'failed').length})
          </button>
        </div>

        {/* Tests Table */}
        {filteredTests.length === 0 ? (
          <div className="empty-state">
            <p>No tests found</p>
            <Link to="/" className="btn btn-primary">
              Create New Test
            </Link>
          </div>
        ) : (
          <div className="tests-table">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>VUs</th>
                  <th>Duration</th>
                  <th>Started</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredTests.map(test => (
                  <tr key={test.id}>
                    <td>
                      <Link to={`/test/${test.id}`} className="test-link">
                        {test.config.name}
                      </Link>
                    </td>
                    <td>
                      <span className="type-badge">{test.config.type}</span>
                    </td>
                    <td>
                      <span className={`status-badge status-${test.status}`}>
                        {test.status}
                      </span>
                    </td>
                    <td>{test.config.vus}</td>
                    <td>{formatDuration(test.start_time, test.end_time)}</td>
                    <td>{new Date(test.start_time).toLocaleString()}</td>
                    <td className="actions">
                      <Link to={`/test/${test.id}`} className="btn btn-secondary btn-sm">
                        View
                      </Link>
                      {test.status === 'running' && (
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => handleStopTest(test.id)}
                        >
                          Stop
                        </button>
                      )}
                      {test.dashboard_url && test.status === 'running' && (
                        <a
                          href={test.dashboard_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-primary btn-sm"
                        >
                          Dashboard
                        </a>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default TestHistory;

