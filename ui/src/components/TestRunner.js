import React, { useState } from 'react';
import { runTest } from '../services/api';
import './TestRunner.css';

const TestRunner = () => {
  const [testType, setTestType] = useState('http');
  const [testStrategy, setTestStrategy] = useState('load');
  const [testName, setTestName] = useState('');
  const [duration, setDuration] = useState('30s');
  const [vus, setVUs] = useState(10);
  const [maxVUs, setMaxVUs] = useState(50);
  const [useCustomScript, setUseCustomScript] = useState(false);
  const [customScript, setCustomScript] = useState('');
  const [isAdvanced, setIsAdvanced] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  // HTTP fields
  const [baseURL, setBaseURL] = useState('');
  const [endpoint, setEndpoint] = useState('/');
  const [httpMethod, setHttpMethod] = useState('GET');
  const [httpBody, setHttpBody] = useState('');

  // Authentication fields (HTTP & gRPC)
  const [authType, setAuthType] = useState('none');
  const [bearerToken, setBearerToken] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [apiKeyHeader, setApiKeyHeader] = useState('X-API-Key');
  const [basicAuthUser, setBasicAuthUser] = useState('');
  const [basicAuthPass, setBasicAuthPass] = useState('');

  // gRPC fields
  const [grpcHost, setGrpcHost] = useState('');
  const [grpcPort, setGrpcPort] = useState('50051');
  const [grpcService, setGrpcService] = useState('');
  const [grpcMethod, setGrpcMethod] = useState('');
  const [grpcRequest, setGrpcRequest] = useState('{}');
  const [grpcUseTLS, setGrpcUseTLS] = useState(false);

  // RabbitMQ fields
  const [rabbitHost, setRabbitHost] = useState('localhost');
  const [rabbitPort, setRabbitPort] = useState('5672');
  const [rabbitUser, setRabbitUser] = useState('guest');
  const [rabbitPass, setRabbitPass] = useState('guest');
  const [exchange, setExchange] = useState('');
  const [queue, setQueue] = useState('');
  const [routingKey, setRoutingKey] = useState('');
  const [messageBody, setMessageBody] = useState('{}');

  // Advanced options
  const [thresholds, setThresholds] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const config = {
        name: testName || `${testType}_${testStrategy}_${Date.now()}`,
        type: testType,
        strategy: testStrategy,
        duration: duration,
        vus: parseInt(vus),
        max_vus: testStrategy === 'stress' ? parseInt(maxVUs) : undefined,
        target: {},
      };

      // If using custom script
      if (useCustomScript && customScript) {
        config.custom_script = customScript;
      } else {
        // Add type-specific configuration
        switch (testType) {
          case 'http':
            config.target.base_url = baseURL;
            config.target.endpoint = endpoint;
            config.target.endpoints = [{
              method: httpMethod,
              path: endpoint,
              body: httpBody || undefined,
            }];
            // Add authentication for HTTP
            if (authType && authType !== 'none') {
              config.target.auth_type = authType;
              if (authType === 'bearer' && bearerToken) {
                config.target.bearer_token = bearerToken;
              } else if (authType === 'apikey' && apiKey) {
                config.target.api_key = apiKey;
                config.target.api_key_header = apiKeyHeader;
              } else if (authType === 'basic' && basicAuthUser && basicAuthPass) {
                config.target.basic_auth_user = basicAuthUser;
                config.target.basic_auth_pass = basicAuthPass;
              }
            }
            break;
          case 'grpc':
            config.target.grpc_host = grpcHost;
            config.target.grpc_port = grpcPort;
            config.target.service = grpcService;
            config.target.grpc_use_tls = grpcUseTLS;
            if (grpcMethod) {
              config.target.methods = [{
                name: grpcMethod,
                request: grpcRequest,
              }];
            }
            // Add authentication for gRPC
            if (authType && authType !== 'none') {
              config.target.auth_type = authType;
              if (authType === 'bearer' && bearerToken) {
                config.target.bearer_token = bearerToken;
              } else if (authType === 'apikey' && apiKey) {
                config.target.api_key = apiKey;
                config.target.api_key_header = apiKeyHeader;
              }
            }
            break;
          case 'rabbitmq':
            config.target.rabbitmq_host = rabbitHost;
            config.target.rabbitmq_port = rabbitPort;
            config.target.rabbitmq_user = rabbitUser;
            config.target.rabbitmq_pass = rabbitPass;
            config.target.exchange = exchange;
            config.target.queue = queue;
            config.target.routing_key = routingKey;
            config.target.message_body = messageBody;
            break;
          default:
            break;
        }
      }

      // Add advanced options
      if (isAdvanced && thresholds) {
        try {
          config.thresholds = JSON.parse(thresholds);
        } catch (e) {
          console.warn('Invalid thresholds JSON, using defaults');
        }
      }

      const response = await runTest(config);
      setResult(response);
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  const getStrategyDescription = () => {
    switch (testStrategy) {
      case 'load':
        return 'Constant load over duration';
      case 'stress':
        return 'Gradually increase load to find breaking point';
      case 'spike':
        return 'Sudden traffic spikes';
      case 'soak':
        return 'Extended duration at constant load';
      default:
        return '';
    }
  };

  return (
    <div className="test-runner">
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Configure Load Test</h2>
        </div>

        <form onSubmit={handleSubmit}>
          {/* Basic Configuration */}
          <div className="form-section">
            <h3 className="section-title">Basic Configuration</h3>
            
            <div className="grid grid-2">
              <div className="form-group">
                <label className="form-label">Test Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={testName}
                  onChange={(e) => setTestName(e.target.value)}
                  placeholder="My Load Test"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Test Type *</label>
                <select
                  className="form-select"
                  value={testType}
                  onChange={(e) => setTestType(e.target.value)}
                  required
                >
                  <option value="http">REST API (HTTP)</option>
                  <option value="grpc">gRPC (with Proto)</option>
                  <option value="rabbitmq">RabbitMQ (Async/Event)</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Test Strategy *</label>
                <select
                  className="form-select"
                  value={testStrategy}
                  onChange={(e) => setTestStrategy(e.target.value)}
                  required
                >
                  <option value="load">Load Test</option>
                  <option value="stress">Stress Test</option>
                  <option value="spike">Spike Test</option>
                  <option value="soak">Soak Test</option>
                </select>
                <small className="form-hint">{getStrategyDescription()}</small>
              </div>

              <div className="form-group">
                <label className="form-label">Duration *</label>
                <input
                  type="text"
                  className="form-input"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  placeholder="30s, 5m, 1h"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Virtual Users (VUs) *</label>
                <input
                  type="number"
                  className="form-input"
                  value={vus}
                  onChange={(e) => setVUs(e.target.value)}
                  min="1"
                  required
                />
              </div>

              {testStrategy === 'stress' && (
                <div className="form-group">
                  <label className="form-label">Max VUs (Stress Target)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={maxVUs}
                    onChange={(e) => setMaxVUs(e.target.value)}
                    min={vus}
                  />
                </div>
              )}
            </div>

            {/* Custom Script Toggle */}
            <div className="form-group" style={{ marginTop: '1rem' }}>
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={useCustomScript}
                  onChange={(e) => setUseCustomScript(e.target.checked)}
                />
                <span>Use Custom k6 Script</span>
              </label>
            </div>
          </div>

          {/* Custom Script or Target Configuration */}
          {useCustomScript ? (
            <div className="form-section">
              <h3 className="section-title">Custom k6 Script</h3>
              <div className="form-group">
                <label className="form-label">k6 Script Content *</label>
                <textarea
                  className="form-textarea"
                  style={{ minHeight: '300px' }}
                  value={customScript}
                  onChange={(e) => setCustomScript(e.target.value)}
                  placeholder="import http from 'k6/http';\n\nexport default function() {\n  // Your custom test code\n}"
                  required
                />
                <small className="form-hint">
                  Provide your own k6 script (script.js, stress-test-script.js, etc.)
                </small>
              </div>
            </div>
          ) : (
            <div className="form-section">
              <h3 className="section-title">
                {testType.toUpperCase()} Target Configuration
              </h3>

              {testType === 'http' && (
                <div className="grid grid-2">
                  <div className="form-group full-width">
                    <label className="form-label">Base URL *</label>
                    <input
                      type="url"
                      className="form-input"
                      value={baseURL}
                      onChange={(e) => setBaseURL(e.target.value)}
                      placeholder="https://api.example.com"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Endpoint *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={endpoint}
                      onChange={(e) => setEndpoint(e.target.value)}
                      placeholder="/api/endpoint"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">HTTP Method</label>
                    <select
                      className="form-select"
                      value={httpMethod}
                      onChange={(e) => setHttpMethod(e.target.value)}
                    >
                      <option value="GET">GET</option>
                      <option value="POST">POST</option>
                      <option value="PUT">PUT</option>
                      <option value="PATCH">PATCH</option>
                      <option value="DELETE">DELETE</option>
                    </select>
                  </div>

                  {(httpMethod === 'POST' || httpMethod === 'PUT' || httpMethod === 'PATCH') && (
                    <div className="form-group full-width">
                      <label className="form-label">Request Body (JSON)</label>
                      <textarea
                        className="form-textarea"
                        value={httpBody}
                        onChange={(e) => setHttpBody(e.target.value)}
                        placeholder='{"key": "value"}'
                      />
                    </div>
                  )}
                </div>
              )}

              {testType === 'grpc' && (
                <div className="grid grid-2">
                  <div className="form-group">
                    <label className="form-label">gRPC Host/IP *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={grpcHost}
                      onChange={(e) => setGrpcHost(e.target.value)}
                      placeholder="localhost or 192.168.1.100"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Port *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={grpcPort}
                      onChange={(e) => setGrpcPort(e.target.value)}
                      placeholder="50051"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Service Name (Proto) *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={grpcService}
                      onChange={(e) => setGrpcService(e.target.value)}
                      placeholder="MyService"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Method Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={grpcMethod}
                      onChange={(e) => setGrpcMethod(e.target.value)}
                      placeholder="GetData"
                    />
                  </div>

                  <div className="form-group full-width">
                    <label className="form-label">Request Payload (JSON)</label>
                    <textarea
                      className="form-textarea"
                      value={grpcRequest}
                      onChange={(e) => setGrpcRequest(e.target.value)}
                      placeholder='{"id": 1}'
                    />
                  </div>

                  <div className="form-group full-width">
                    <label className="checkbox-label">
                      <input
                        type="checkbox"
                        checked={grpcUseTLS}
                        onChange={(e) => setGrpcUseTLS(e.target.checked)}
                      />
                      <span>Use TLS (Secure Connection)</span>
                    </label>
                  </div>
                </div>
              )}

              {/* Authentication Section for HTTP and gRPC */}
              {(testType === 'http' || testType === 'grpc') && (
                <div className="form-section" style={{ marginTop: '1.5rem', paddingTop: '1.5rem', borderTop: '1px solid #e5e7eb' }}>
                  <h4 className="section-subtitle">🔐 Authentication (Optional)</h4>
                  
                  <div className="grid grid-2">
                    <div className="form-group full-width">
                      <label className="form-label">Authentication Type</label>
                      <select
                        className="form-select"
                        value={authType}
                        onChange={(e) => setAuthType(e.target.value)}
                      >
                        <option value="none">None (Public API)</option>
                        <option value="bearer">Bearer Token (JWT/OAuth)</option>
                        <option value="apikey">API Key</option>
                        {testType === 'http' && <option value="basic">Basic Auth (Username/Password)</option>}
                      </select>
                    </div>

                    {authType === 'bearer' && (
                      <div className="form-group full-width">
                        <label className="form-label">Bearer Token *</label>
                        <input
                          type="text"
                          className="form-input"
                          value={bearerToken}
                          onChange={(e) => setBearerToken(e.target.value)}
                          placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                          required
                        />
                        <small className="form-hint">
                          JWT token, OAuth access token, etc. Will be sent as: Authorization: Bearer &lt;token&gt;
                        </small>
                      </div>
                    )}

                    {authType === 'apikey' && (
                      <>
                        <div className="form-group">
                          <label className="form-label">API Key *</label>
                          <input
                            type="text"
                            className="form-input"
                            value={apiKey}
                            onChange={(e) => setApiKey(e.target.value)}
                            placeholder="sk_live_1234567890abcdef"
                            required
                          />
                        </div>
                        <div className="form-group">
                          <label className="form-label">Header Name</label>
                          <input
                            type="text"
                            className="form-input"
                            value={apiKeyHeader}
                            onChange={(e) => setApiKeyHeader(e.target.value)}
                            placeholder="X-API-Key"
                          />
                          <small className="form-hint">
                            Default: X-API-Key
                          </small>
                        </div>
                      </>
                    )}

                    {authType === 'basic' && testType === 'http' && (
                      <>
                        <div className="form-group">
                          <label className="form-label">Username *</label>
                          <input
                            type="text"
                            className="form-input"
                            value={basicAuthUser}
                            onChange={(e) => setBasicAuthUser(e.target.value)}
                            placeholder="username"
                            required
                          />
                        </div>
                        <div className="form-group">
                          <label className="form-label">Password *</label>
                          <input
                            type="password"
                            className="form-input"
                            value={basicAuthPass}
                            onChange={(e) => setBasicAuthPass(e.target.value)}
                            placeholder="password"
                            required
                          />
                        </div>
                      </>
                    )}
                  </div>
                </div>
              )}

              {testType === 'rabbitmq' && (
                <div className="grid grid-2">
                  <div className="form-group">
                    <label className="form-label">RabbitMQ Host/IP *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={rabbitHost}
                      onChange={(e) => setRabbitHost(e.target.value)}
                      placeholder="localhost or 192.168.1.100"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Port *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={rabbitPort}
                      onChange={(e) => setRabbitPort(e.target.value)}
                      placeholder="5672"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Username</label>
                    <input
                      type="text"
                      className="form-input"
                      value={rabbitUser}
                      onChange={(e) => setRabbitUser(e.target.value)}
                      placeholder="guest"
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Password</label>
                    <input
                      type="password"
                      className="form-input"
                      value={rabbitPass}
                      onChange={(e) => setRabbitPass(e.target.value)}
                      placeholder="guest"
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Exchange</label>
                    <input
                      type="text"
                      className="form-input"
                      value={exchange}
                      onChange={(e) => setExchange(e.target.value)}
                      placeholder="my_exchange"
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Queue</label>
                    <input
                      type="text"
                      className="form-input"
                      value={queue}
                      onChange={(e) => setQueue(e.target.value)}
                      placeholder="my_queue"
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Routing Key</label>
                    <input
                      type="text"
                      className="form-input"
                      value={routingKey}
                      onChange={(e) => setRoutingKey(e.target.value)}
                      placeholder="routing.key"
                    />
                  </div>

                  <div className="form-group full-width">
                    <label className="form-label">Message Body (JSON)</label>
                    <textarea
                      className="form-textarea"
                      value={messageBody}
                      onChange={(e) => setMessageBody(e.target.value)}
                      placeholder='{"event": "test", "data": "value"}'
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Advanced Options */}
          <div className="form-section">
            <div className="advanced-toggle">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setIsAdvanced(!isAdvanced)}
              >
                {isAdvanced ? '▼' : '▶'} Advanced Options (Thresholds)
              </button>
            </div>

            {isAdvanced && (
              <div className="form-group" style={{ marginTop: '1rem' }}>
                <label className="form-label">Custom Thresholds (JSON)</label>
                <textarea
                  className="form-textarea"
                  value={thresholds}
                  onChange={(e) => setThresholds(e.target.value)}
                  placeholder='{"http_req_duration": ["p(95)<500"], "http_req_failed": ["rate<0.1"]}'
                />
                <small className="form-hint">
                  Leave empty to use recommended thresholds for selected strategy
                </small>
              </div>
            )}
          </div>

          {/* Submit */}
          <div className="form-actions">
            <button
              type="submit"
              className="btn btn-primary btn-large"
              disabled={loading}
            >
              {loading ? 'Starting Test...' : `🚀 Run ${testStrategy.charAt(0).toUpperCase() + testStrategy.slice(1)} Test`}
            </button>
          </div>
        </form>

        {/* Results */}
        {error && (
          <div className="alert alert-error">
            <strong>Error:</strong> {error}
          </div>
        )}

        {result && (
          <div className="alert alert-success">
            <h3>✅ Test Started Successfully!</h3>
            <p><strong>Test ID:</strong> {result.test_id}</p>
            <p><strong>Status:</strong> {result.status}</p>
            <p><strong>Strategy:</strong> {testStrategy}</p>
            {result.dashboard_url && (
              <p>
                <strong>📊 k6 Dashboard:</strong>{' '}
                <a href={result.dashboard_url} target="_blank" rel="noopener noreferrer" className="dashboard-link">
                  {result.dashboard_url}
                </a>
              </p>
            )}
            <p style={{ marginTop: '1rem' }}>
              <a href={`/test/${result.test_id}`} className="btn btn-secondary">
                View Test Details
              </a>
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default TestRunner;
