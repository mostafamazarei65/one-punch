// Custom Stress Test Script Example
// This script gradually increases load to find system breaking point

import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate, Trend } from 'k6/metrics';

// Custom metrics
const errorRate = new Rate('errors');
const responseTime = new Trend('response_time');

// Stress test configuration
export const options = {
  stages: [
    { duration: '1m', target: 20 },   // Warm up
    { duration: '2m', target: 50 },   // Ramp up
    { duration: '2m', target: 100 },  // Continue ramping
    { duration: '2m', target: 200 },  // Stress level
    { duration: '2m', target: 300 },  // Breaking point
    { duration: '2m', target: 300 },  // Hold at max
    { duration: '2m', target: 0 },    // Ramp down
  ],
  thresholds: {
    'http_req_duration': ['p(95)<2000'], // More lenient for stress
    'errors': ['rate<0.25'],              // Allow higher error rate
  },
};

// Configuration - Update these for your service
const BASE_URL = 'https://your-api.example.com';
const API_KEY = 'your-api-key'; // If needed

export default function () {
  const startTime = Date.now();
  
  // Make request
  const response = http.get(`${BASE_URL}/api/endpoint`, {
    headers: {
      'Authorization': `Bearer ${API_KEY}`,
      'Content-Type': 'application/json',
    },
  });
  
  const duration = Date.now() - startTime;
  responseTime.add(duration);
  
  // Check response
  const result = check(response, {
    'status is 200': (r) => r.status === 200,
    'response time < 5s': () => duration < 5000,
  });
  
  errorRate.add(!result);
  
  // Log errors during stress
  if (!result) {
    console.error(`Error at VU ${__VU}: Status ${response.status}, Time ${duration}ms`);
  }
  
  sleep(1);
}

export function handleSummary(data) {
  console.log('====== Stress Test Summary ======');
  console.log(`Total Requests: ${data.metrics.http_reqs.values.count}`);
  console.log(`Failed Requests: ${data.metrics.errors.values.rate * 100}%`);
  console.log(`Avg Response Time: ${data.metrics.response_time.values.avg.toFixed(2)}ms`);
  console.log(`P95 Response Time: ${data.metrics.response_time.values['p(95)'].toFixed(2)}ms`);
  console.log(`P99 Response Time: ${data.metrics.response_time.values['p(99)'].toFixed(2)}ms`);
  
  return {
    'stdout': 'Stress test completed - check dashboard for details',
  };
}

