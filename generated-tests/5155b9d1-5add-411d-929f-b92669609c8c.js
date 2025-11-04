import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate, Trend, Counter } from 'k6/metrics';
import encoding from 'k6/encoding';

// Custom metrics
const errorRate = new Rate('errors');
const requestDuration = new Trend('request_duration');
const requestCount = new Counter('requests');

// Test configuration
export const options = {
  stages: [
    { duration: '30s', target: 10 },
    { duration: '30s', target: 10 },
    { duration: '30s', target: 0 },
  ],
  thresholds: {
    'http_req_duration': ['p(95)<500', 'p(99)<1000'],
    'http_req_failed': ['rate<0.05'],
  },
};

// Base URL
const BASE_URL = 'https://api.foodstg.com/';

// Build headers with authentication
const HEADERS = {
  'Content-Type': 'application/json',
};
// Bearer token authentication
HEADERS['Authorization'] = 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJHdWVzdElkIjoiZDYxNDY1MTQtZGYxZC00ZmU2LTk1OTItNDE2YjE0YzAzNzBjIiwiVHlwZSI6Ikd1ZXN0IiwiRXhwaXJlSW4iOiIxMDgwMDAwMCIsIm5iZiI6MTc2MTA0MTgxMSwiZXhwIjoxNzYxMDUyNjExLCJpYXQiOjE3NjEwNDE4MTEsImlzcyI6Imh0dHBzOi8vbG9jYWxob3N0OjUwMDEiLCJhdWQiOiJodHRwczovL2xvY2FsaG9zdDo1MDAxIn0.URfy18-qLnCb7YEU0yvYd0Jo0w1lulXwtGZ_p11QYh0';
// Endpoints configuration
const endpoints = [
  {
    method: 'GET',
    path: '/',
    weight: 1,
  },
];

// Calculate total weight for weighted selection
const totalWeight = endpoints.reduce((sum, ep) => sum + ep.weight, 0);

function selectEndpoint() {
  let random = Math.random() * totalWeight;
  for (const endpoint of endpoints) {
    random -= endpoint.weight;
    if (random <= 0) {
      return endpoint;
    }
  }
  return endpoints[0];
}

export default function () {
  // Select endpoint based on weight
  const endpoint = selectEndpoint();
  const url = `${BASE_URL}${endpoint.path}`;
  const headers = { ...HEADERS, ...endpoint.headers };
  
  let response;
  const startTime = new Date();
  
  switch (endpoint.method.toUpperCase()) {
    case 'GET':
      response = http.get(url, { headers });
      break;
    case 'POST':
      response = http.post(url, endpoint.body ? JSON.stringify(endpoint.body) : null, { headers });
      break;
    case 'PUT':
      response = http.put(url, endpoint.body ? JSON.stringify(endpoint.body) : null, { headers });
      break;
    case 'DELETE':
      response = http.del(url, endpoint.body ? JSON.stringify(endpoint.body) : null, { headers });
      break;
    case 'PATCH':
      response = http.patch(url, endpoint.body ? JSON.stringify(endpoint.body) : null, { headers });
      break;
    default:
      response = http.get(url, { headers });
  }
  
  const duration = new Date() - startTime;
  
  // Record metrics
  requestCount.add(1);
  requestDuration.add(duration);
  
  // Check response
  const result = check(response, {
    'status is 2xx': (r) => r.status >= 200 && r.status < 300,
    'response time < 2s': (r) => r.timings.duration < 2000,
    'response has body': (r) => r.body.length > 0,
  });
  
  errorRate.add(!result);
  
  // Optional: Add think time between requests
  sleep(0.1);
}

export function handleSummary(data) {
  return {
    'stdout': textSummary(data, { indent: ' ', enableColors: true }),
  };
}

function textSummary(data, options) {
  const indent = options.indent || '';
  const enableColors = options.enableColors || false;
  
  let summary = '\n';
  summary += `${indent}Test: http_load_1761041979166\n`;
  summary += `${indent}Duration: 30s\n`;
  summary += `${indent}VUs: 10\n\n`;
  
  if (data.metrics.http_reqs) {
    summary += `${indent}Requests: ${data.metrics.http_reqs.values.count}\n`;
    summary += `${indent}Request Rate: ${data.metrics.http_reqs.values.rate.toFixed(2)}/s\n`;
  }
  
  if (data.metrics.http_req_duration) {
    summary += `${indent}Avg Duration: ${data.metrics.http_req_duration.values.avg.toFixed(2)}ms\n`;
    summary += `${indent}P95 Duration: ${data.metrics.http_req_duration.values['p(95)'].toFixed(2)}ms\n`;
    summary += `${indent}P99 Duration: ${data.metrics.http_req_duration.values['p(99)'].toFixed(2)}ms\n`;
  }
  
  if (data.metrics.http_req_failed) {
    const failRate = (data.metrics.http_req_failed.values.rate * 100).toFixed(2);
    summary += `${indent}Failed Requests: ${failRate}%\n`;
  }
  
  return summary;
}

