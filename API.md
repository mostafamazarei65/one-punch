# API Documentation

Base URL: `http://localhost:8088/api/v1`

## Endpoints

### Health Check

**GET** `/health`

Check the health status of the orchestrator and k6 availability.

**Response:**
```json
{
  "status": "healthy",
  "k6_available": true,
  "timestamp": "2024-01-01T12:00:00Z"
}
```

---

### Run Test

**POST** `/run-test`

Start a new load test execution.

**Request Body:**
```json
{
  "config": {
    "name": "string (required)",
    "type": "http|grpc|rabbitmq|custom (required)",
    "duration": "string (required, e.g., '30s', '5m', '1h')",
    "vus": "number (required, virtual users)",
    "iterations": "number (optional, total iterations)",
    "stages": [
      {
        "duration": "string",
        "target": "number (target VUs)"
      }
    ],
    "target": {
      // Type-specific configuration (see below)
    },
    "options": {
      // Additional k6 options
    },
    "thresholds": {
      "http_req_duration": ["p(95)<500"],
      "http_req_failed": ["rate<0.1"]
    }
  }
}
```

**Target Configuration by Type:**

#### HTTP
```json
{
  "base_url": "https://api.example.com",
  "endpoints": [
    {
      "method": "GET|POST|PUT|DELETE|PATCH",
      "path": "/api/endpoint",
      "body": "string (JSON)",
      "headers": {
        "Header-Name": "value"
      },
      "weight": "number (for distribution)"
    }
  ],
  "headers": {
    "Authorization": "Bearer token"
  }
}
```

#### gRPC
```json
{
  "grpc_address": "localhost:50051",
  "service": "ServiceName",
  "methods": [
    {
      "name": "MethodName",
      "request": "{\"key\": \"value\"}",
      "stream": false,
      "weight": 1
    }
  ],
  "proto_file": "/path/to/proto (optional)"
}
```

#### RabbitMQ
```json
{
  "amqp_url": "amqp://user:pass@host:5672/",
  "exchange": "exchange_name",
  "queue": "queue_name",
  "routing_key": "routing.key",
  "message_body": "{\"message\": \"data\"}"
}
```

#### Custom
```json
{
  "custom_script": "k6 script content as string"
}
```

**Response:**
```json
{
  "test_id": "uuid",
  "status": "running",
  "dashboard_url": "http://localhost:5665",
  "message": "Test execution started successfully"
}
```

**Status Codes:**
- `200 OK` - Test started successfully
- `400 Bad Request` - Invalid configuration
- `500 Internal Server Error` - Server error

---

### Get Test Status

**GET** `/tests/:id/status`

Get the current status and metrics of a test execution.

**Parameters:**
- `id` (path) - Test ID (UUID)

**Response:**
```json
{
  "test_id": "uuid",
  "status": "pending|running|completed|failed|stopped",
  "dashboard_url": "http://localhost:5665",
  "start_time": "2024-01-01T12:00:00Z",
  "end_time": "2024-01-01T12:05:00Z",
  "duration": "5m0s",
  "metrics": {
    "request_count": 1000,
    "failure_count": 5,
    "avg_response_time": 123.45,
    "p95_response_time": 250.00,
    "p99_response_time": 500.00,
    "rps": 33.33
  },
  "error": "error message if failed"
}
```

**Status Codes:**
- `200 OK` - Success
- `404 Not Found` - Test ID not found

---

### Stop Test

**DELETE** `/tests/:id/stop`

Stop a running test execution.

**Parameters:**
- `id` (path) - Test ID (UUID)

**Response:**
```json
{
  "message": "Test stopped successfully"
}
```

**Status Codes:**
- `200 OK` - Test stopped
- `404 Not Found` - Test ID not found
- `500 Internal Server Error` - Failed to stop test

---

### List Tests

**GET** `/tests`

List all test executions.

**Response:**
```json
{
  "tests": [
    {
      "id": "uuid",
      "config": {
        "name": "Test Name",
        "type": "http",
        "duration": "5m",
        "vus": 10
      },
      "status": "completed",
      "start_time": "2024-01-01T12:00:00Z",
      "end_time": "2024-01-01T12:05:00Z",
      "dashboard_url": "http://localhost:5665"
    }
  ]
}
```

**Status Codes:**
- `200 OK` - Success

---

### Get Test Details

**GET** `/tests/:id`

Get full details of a test execution including configuration and metrics.

**Parameters:**
- `id` (path) - Test ID (UUID)

**Response:**
```json
{
  "id": "uuid",
  "config": {
    "name": "Test Name",
    "type": "http",
    "duration": "5m",
    "vus": 10,
    "target": { /* full target config */ },
    "thresholds": { /* thresholds */ }
  },
  "status": "completed",
  "dashboard_url": "http://localhost:5665",
  "start_time": "2024-01-01T12:00:00Z",
  "end_time": "2024-01-01T12:05:00Z",
  "script_path": "/path/to/script.js",
  "report_path": "/path/to/report.html",
  "error": "error if any",
  "metrics": {
    "request_count": 1000,
    "failure_count": 5,
    "avg_response_time": 123.45,
    "p95_response_time": 250.00,
    "p99_response_time": 500.00,
    "rps": 33.33
  }
}
```

**Status Codes:**
- `200 OK` - Success
- `404 Not Found` - Test ID not found

---

### List Templates

**GET** `/templates`

List available test templates.

**Response:**
```json
{
  "templates": [
    {
      "type": "http",
      "name": "HTTP Load Test",
      "description": "Standard HTTP/REST API load testing"
    },
    {
      "type": "grpc",
      "name": "gRPC Streaming Test",
      "description": "gRPC service testing with streaming support"
    },
    {
      "type": "rabbitmq",
      "name": "RabbitMQ Load Test",
      "description": "Message queue load testing via AMQP"
    },
    {
      "type": "custom",
      "name": "Custom Async Flow",
      "description": "Custom asynchronous workflow testing"
    }
  ]
}
```

**Status Codes:**
- `200 OK` - Success

---

## Example Usage

### Start HTTP Load Test

```bash
curl -X POST http://localhost:8088/api/v1/run-test \
  -H "Content-Type: application/json" \
  -d '{
    "config": {
      "name": "API Load Test",
      "type": "http",
      "duration": "2m",
      "vus": 20,
      "target": {
        "base_url": "https://httpbin.org",
        "endpoints": [
          {
            "method": "GET",
            "path": "/get"
          }
        ]
      }
    }
  }'
```

### Check Test Status

```bash
TEST_ID="your-test-id"
curl http://localhost:8088/api/v1/tests/$TEST_ID/status
```

### Stop Test

```bash
TEST_ID="your-test-id"
curl -X DELETE http://localhost:8088/api/v1/tests/$TEST_ID/stop
```

## Error Responses

All endpoints may return error responses in this format:

```json
{
  "error": "Error message describing what went wrong"
}
```

Common HTTP Status Codes:
- `400 Bad Request` - Invalid input
- `404 Not Found` - Resource not found
- `500 Internal Server Error` - Server error

## Rate Limiting

Currently, no rate limiting is implemented. Consider adding rate limiting in production deployments.

## Authentication

Currently, no authentication is required. In production, implement:
- API key authentication
- JWT tokens
- OAuth 2.0

## CORS

CORS is enabled for all origins by default. Configure `AllowedOrigins` in production for security.

