# 🚀 Load Test Orchestrator

A comprehensive load testing platform that supports HTTP/REST APIs, gRPC streaming, RabbitMQ, and custom async workflows. Built with Go, k6, and React.

## ✨ Features

- **Multi-Protocol Support**
  - 🌐 HTTP/REST API load testing
  - 📡 gRPC streaming with experimental support
  - 🐰 RabbitMQ message queue testing
  - ⚡ Custom async workflow testing

- **User-Friendly Web UI**
  - Configure tests with an intuitive interface
  - View real-time dashboards
  - Track test history and metrics
  - Monitor live test execution

- **Powerful k6 Engine**
  - xk6-dashboard for live metrics visualization
  - xk6-exec for execution control
  - xk6-grpc for enhanced gRPC support
  - Customizable test scenarios

- **Production-Ready**
  - Docker support for easy deployment
  - RESTful API for automation
  - Configurable thresholds and stages
  - Comprehensive metrics and reporting

## 🏗️ Architecture

```
┌────────────────────────────┐
│        Web Browser         │
│ (QA, Dev, Manual trigger)  │
└─────────────┬──────────────┘
              │
   HTTP (JSON API, Port 8088)
              │
┌─────────────┴──────────────┐
│    Go Orchestrator API     │
│----------------------------│
│ • REST endpoints           │
│ • Test config generation   │
│ • k6 process management    │
│ • Dashboard integration    │
└─────────────┬──────────────┘
              │
   exec.Command (k6 run)
              │
┌─────────────┴──────────────┐
│        k6 Engine           │
│----------------------------│
│ • Executes test scripts    │
│ • Collects metrics         │
│ • Streams to dashboard     │
└─────────────┬──────────────┘
              │
       Port 5665 (Dashboard)
              │
┌─────────────┴──────────────┐
│   xk6-dashboard Web UI     │
│ Live metrics & charts      │
└────────────────────────────┘
```

## 📋 Prerequisites

- **Go 1.21+** - For building the orchestrator
- **Node.js 16+** - For building the React UI
- **k6 with extensions** - For running load tests
- **Docker** (optional) - For containerized deployment

## 🚀 Quick Start

### 1. Build k6 with Extensions

```bash
# Make the build script executable
chmod +x build-k6.sh

# Build k6 with required extensions
./build-k6.sh

# Or use Make
make k6-build
```

This builds k6 with:
- `xk6-dashboard` - Live dashboard UI
- `xk6-exec` - Execution control
- `xk6-grpc` - Enhanced gRPC support
- `xk6-output-prometheus-remote` - Prometheus integration

### 2. Build and Run Locally

```bash
# Install dependencies
go mod download

# Build UI
cd ui && npm install && npm run build && cd ..

# Run the orchestrator
go run .

# Or use Make
make setup
make run
```

The API will be available at `http://localhost:8088`
The UI will be available at `http://localhost:8088/ui`

### 3. Using Docker

```bash
# Build and start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

## 📖 Usage

### Web UI

1. Navigate to `http://localhost:8088/ui`
2. Select your test type (HTTP, gRPC, RabbitMQ, or Custom)
3. Configure test parameters
4. Click "Run Test"
5. View live metrics in the dashboard

### API Endpoints

#### Run a Test

```bash
curl -X POST http://localhost:8088/api/v1/run-test \
  -H "Content-Type: application/json" \
  -d '{
    "config": {
      "name": "API Load Test",
      "type": "http",
      "duration": "30s",
      "vus": 10,
      "target": {
        "base_url": "https://api.example.com",
        "endpoints": [
          {
            "method": "GET",
            "path": "/users"
          }
        ]
      }
    }
  }'
```

#### Get Test Status

```bash
curl http://localhost:8088/api/v1/tests/{test-id}/status
```

#### List All Tests

```bash
curl http://localhost:8088/api/v1/tests
```

#### Stop a Test

```bash
curl -X DELETE http://localhost:8088/api/v1/tests/{test-id}/stop
```

## 🔧 Configuration Examples

### HTTP Load Test

```json
{
  "config": {
    "name": "REST API Test",
    "type": "http",
    "duration": "5m",
    "vus": 50,
    "target": {
      "base_url": "https://api.example.com",
      "endpoints": [
        {
          "method": "POST",
          "path": "/api/data",
          "body": "{\"key\": \"value\"}",
          "weight": 1
        }
      ],
      "headers": {
        "Authorization": "Bearer token123"
      }
    },
    "thresholds": {
      "http_req_duration": ["p(95)<500"],
      "http_req_failed": ["rate<0.1"]
    }
  }
}
```

### gRPC Test

```json
{
  "config": {
    "name": "gRPC Streaming Test",
    "type": "grpc",
    "duration": "3m",
    "vus": 20,
    "target": {
      "grpc_address": "localhost:50051",
      "service": "MyService",
      "methods": [
        {
          "name": "GetData",
          "request": "{\"id\": 1}",
          "stream": false
        }
      ]
    }
  }
}
```

### RabbitMQ Test

```json
{
  "config": {
    "name": "RabbitMQ Load Test",
    "type": "rabbitmq",
    "duration": "2m",
    "vus": 30,
    "target": {
      "amqp_url": "amqp://guest:guest@localhost:5672/",
      "exchange": "test_exchange",
      "queue": "test_queue",
      "routing_key": "test.key",
      "message_body": "{\"message\": \"Hello\"}"
    }
  }
}
```

### Load Stages

```json
{
  "config": {
    "name": "Ramp Test",
    "type": "http",
    "vus": 10,
    "stages": [
      {"duration": "30s", "target": 10},
      {"duration": "1m", "target": 50},
      {"duration": "30s", "target": 100},
      {"duration": "1m", "target": 50},
      {"duration": "30s", "target": 0}
    ],
    "target": {
      "base_url": "https://api.example.com"
    }
  }
}
```

## 🛠️ Development

### Project Structure

```
.
├── main.go                 # Application entry point
├── internal/
│   ├── api/               # HTTP server setup
│   ├── config/            # Configuration management
│   ├── handlers/          # Request handlers
│   ├── executor/          # k6 execution logic
│   ├── models/            # Data models
│   └── storage/           # In-memory storage
├── templates/             # k6 test templates
│   ├── http.js.tmpl
│   ├── grpc.js.tmpl
│   ├── rabbitmq.js.tmpl
│   └── custom.js.tmpl
├── ui/                    # React frontend
│   └── src/
│       ├── components/    # React components
│       └── services/      # API client
├── Dockerfile
├── docker-compose.yml
└── Makefile
```

### Make Commands

```bash
make help          # Show all available commands
make build         # Build Go application
make run           # Run locally
make test          # Run tests
make k6-build      # Build k6 with extensions
make ui-install    # Install UI dependencies
make ui-build      # Build UI for production
make ui-dev        # Run UI in development mode
make docker-build  # Build Docker image
make docker-up     # Start with docker-compose
make setup         # Setup development environment
```

### Environment Variables

```bash
SERVER_ADDRESS=:8088              # API server address
K6_BINARY_PATH=/usr/local/bin/k6 # Path to k6 binary
DASHBOARD_PORT=5665               # k6 dashboard port
TEST_SCRIPTS_DIR=./generated-tests
TEMPLATES_DIR=./templates
REPORTS_DIR=./reports
```

## 📊 Dashboard

When a test is running, access the live k6 dashboard at:
`http://localhost:5665`

The dashboard provides:
- Real-time request rate (RPS)
- Response time percentiles (p50, p95, p99)
- Error rates
- Active virtual users
- Custom metrics

## 🧪 Testing Different Protocols

### HTTP/REST
- Standard HTTP methods (GET, POST, PUT, DELETE, PATCH)
- Custom headers and authentication
- Request/response validation
- Weighted endpoint distribution

### gRPC
- Unary and streaming calls
- Protocol buffer support
- Reflection API support
- Custom metadata

### RabbitMQ
- Message publishing via Management API
- Exchange and queue configuration
- Routing key support
- Message persistence

### Custom Async
- WebSocket connections
- Server-Sent Events (SSE)
- Polling workflows
- Complex async patterns

## 🐛 Troubleshooting

### k6 not found

```bash
# Ensure k6 is in your PATH
export K6_BINARY_PATH=/path/to/k6

# Or install k6
brew install k6  # macOS
```

### Dashboard not accessible

- Ensure port 5665 is not in use
- Check that the test is running
- Verify firewall settings

### RabbitMQ connection failed

- Ensure RabbitMQ Management Plugin is enabled
- Verify credentials and connection URL
- Check that RabbitMQ is running on port 5672

## 📝 API Reference

### POST /api/v1/run-test
Start a new load test

**Request Body:**
```json
{
  "config": {
    "name": "string",
    "type": "http|grpc|rabbitmq|custom",
    "duration": "string",
    "vus": number,
    "target": {}
  }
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

### GET /api/v1/tests/:id/status
Get test execution status and metrics

### DELETE /api/v1/tests/:id/stop
Stop a running test

### GET /api/v1/tests
List all tests

### GET /api/v1/health
Health check endpoint

## 🚢 Deployment

### Docker Deployment

```bash
# Production build
docker build -t load-test-orchestrator:latest .

# Run with environment variables
docker run -d \
  -p 8088:8088 \
  -p 5665:5665 \
  -e SERVER_ADDRESS=:8088 \
  --name load-test-orchestrator \
  load-test-orchestrator:latest
```

### Kubernetes Deployment

See `k8s/` directory for Kubernetes manifests (if provided).

## 📄 License

MIT License - feel free to use this in your projects!

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📚 Resources

- [k6 Documentation](https://k6.io/docs/)
- [xk6-dashboard](https://github.com/grafana/xk6-dashboard)
- [xk6-grpc](https://github.com/szkiba/xk6-grpc)
- [Grafana k6 Extensions](https://k6.io/docs/extensions/)

## 💡 Examples

Check the `/examples` directory for more usage examples and sample configurations.

---

Built with ❤️ using Go, k6, and React

