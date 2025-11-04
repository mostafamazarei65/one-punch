// Custom Load Test Script Example
// This script maintains constant load over time

import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter, Rate, Trend } from 'k6/metrics';

// Custom metrics
const requestCount = new Counter('requests');
const errorRate = new Rate('errors');
const responseTime = new Trend('response_time');

// Load test configuration
export const options = {
  vus: 50,              // 50 concurrent virtual users
  duration: '5m',       // Run for 5 minutes
  
  thresholds: {
    'http_req_duration': ['p(95)<500', 'p(99)<1000'],
    'http_req_failed': ['rate<0.05'],
    'errors': ['rate<0.05'],
  },
};

// Configuration - Update these for your service
const BASE_URL = 'https://your-api.example.com';
const ENDPOINTS = [
  { path: '/api/users', weight: 3 },
  { path: '/api/products', weight: 2 },
  { path: '/api/orders', weight: 1 },
];

// Weighted endpoint selection
function selectEndpoint() {
  const totalWeight = ENDPOINTS.reduce((sum, ep) => sum + ep.weight, 0);
  let random = Math.random() * totalWeight;
  
  for (const endpoint of ENDPOINTS) {
    random -= endpoint.weight;
    if (random <= 0) {
      return endpoint.path;
    }
  }
  return ENDPOINTS[0].path;
}

export default function () {
  const endpoint = selectEndpoint();
  const startTime = Date.now();
  
  // Make request
  const response = http.get(`${BASE_URL}${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': 'k6-load-test',
    },
  });
  
  const duration = Date.now() - startTime;
  
  // Record metrics
  requestCount.add(1);
  responseTime.add(duration);
  
  // Check response
  const result = check(response, {
    'status is 2xx': (r) => r.status >= 200 && r.status < 300,
    'response time < 2s': () => duration < 2000,
    'has body': (r) => r.body.length > 0,
  });
  
  errorRate.add(!result);
  
  // Think time between requests (realistic user behavior)
  sleep(Math.random() * 2 + 1); // 1-3 seconds
}

export function handleSummary(data) {
  const summary = {
    'Total Requests': data.metrics.requests.values.count,
    'Request Rate': `${data.metrics.http_reqs.values.rate.toFixed(2)}/s`,
    'Avg Response Time': `${data.metrics.response_time.values.avg.toFixed(2)}ms`,
    'P95 Response Time': `${data.metrics.response_time.values['p(95)'].toFixed(2)}ms`,
    'P99 Response Time': `${data.metrics.response_time.values['p(99)'].toFixed(2)}ms`,
    'Error Rate': `${(data.metrics.errors.values.rate * 100).toFixed(2)}%`,
  };
  
  console.log('\n====== Load Test Summary ======');
  Object.entries(summary).forEach(([key, value]) => {
    console.log(`${key}: ${value}`);
  });
  
  return {
    'stdout': JSON.stringify(summary, null, 2),
  };
}

