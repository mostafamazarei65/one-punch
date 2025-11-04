# Quick Start Guide

This guide will get you up and running with the Load Test Orchestrator in minutes.

## 🚀 Installation

### Option 1: Docker (Easiest)

```bash
# Clone the repository
git clone <your-repo>
cd load-test-orchestrator

# Start with Docker Compose
docker-compose up -d

# Access the UI
open http://localhost:8088/ui
```

### Option 2: Local Development

```bash
# 1. Build k6 with extensions
chmod +x build-k6.sh
./build-k6.sh

# 2. Setup and run
make setup
make run

# 3. Access the UI
open http://localhost:8088/ui
```

## 📊 Running Your First Test

### Via Web UI

1. **Open the UI**: Navigate to `http://localhost:8088/ui`

2. **Select Test Type**:
   - REST API (HTTP)
   - gRPC (with Proto)
   - RabbitMQ (Async/Event)

3. **Choose Test Strategy**:
   - **Load Test**: Constant load over duration
   - **Stress Test**: Gradually increase to breaking point
   - **Spike Test**: Sudden traffic spikes
   - **Soak Test**: Extended duration test

4. **Configure Target**:
   
   **For REST API:**
   - Base URL: `https://httpbin.org`
   - Endpoint: `/get`
   - Method: `GET`
   
   **For gRPC:**
   - Host/IP: `localhost`
   - Port: `50051`
   - Service Name: `MyService`
   - Method: `GetData`
   
   **For RabbitMQ:**
   - Host/IP: `localhost`
   - Port: `5672`
   - Username: `guest`
   - Password: `guest`
   - Queue: `test_queue`

5. **Set Load Parameters**:
   - Duration: `2m`
   - Virtual Users (VUs): `20`
   - Max VUs (for stress): `100`

6. **Run Test**: Click "🚀 Run Load Test"

7. **View Dashboard**: Click the dashboard URL to see live metrics

### Via API

```bash
# Load Test Example
curl -X POST http://localhost:8088/api/v1/run-test \
  -H "Content-Type: application/json" \
  -d '{
    "config": {
      "name": "Quick Load Test",
      "type": "http",
      "strategy": "load",
      "duration": "2m",
      "vus": 20,
      "target": {
        "base_url": "https://httpbin.org",
        "endpoint": "/get"
      }
    }
  }'

# Stress Test Example
curl -X POST http://localhost:8088/api/v1/run-test \
  -H "Content-Type: application/json" \
  -d '{
    "config": {
      "name": "API Stress Test",
      "type": "http",
      "strategy": "stress",
      "duration": "5m",
      "vus": 10,
      "max_vus": 100,
      "target": {
        "base_url": "https://your-api.example.com",
        "endpoint": "/api/endpoint"
      }
    }
  }'
```

## 📈 Using Custom Scripts

### Upload Your Own k6 Script

1. Check "Use Custom k6 Script" in the UI
2. Paste your script content:

```javascript
import http from 'k6/http';

export const options = {
  vus: 50,
  duration: '5m',
};

export default function() {
  http.get('https://your-api.com/endpoint');
}
```

### Or Use Example Scripts

See the `examples/` directory:
- `load-test-script.js` - Constant load test
- `stress-test-script.js` - Stress test with ramping

```bash
# Via API with custom script
curl -X POST http://localhost:8088/api/v1/run-test \
  -H "Content-Type: application/json" \
  -d @examples/load-test-http.json
```

## 📊 Viewing Results

### k6 Dashboard (Live Metrics)

When a test is running, access the dashboard at:
```
http://localhost:5665
```

Features:
- Real-time RPS (requests per second)
- Response time graphs (p50, p95, p99)
- Error rate tracking
- Active VU monitoring
- Custom metrics

### Test History

View all test executions in the UI:
- Go to "Test History" tab
- Filter by status (running, completed, failed)
- Click on any test to see details
- View final metrics and configurations

## 🎯 Test Strategies Explained

### Load Test
Maintains constant load to verify system can handle expected traffic.

**When to use:**
- Verify performance SLAs
- Establish baseline metrics
- Pre-production validation

**Configuration:**
```json
{
  "strategy": "load",
  "vus": 50,
  "duration": "5m"
}
```

### Stress Test
Gradually increases load to find system breaking point.

**When to use:**
- Find capacity limits
- Identify bottlenecks
- Plan for scaling

**Configuration:**
```json
{
  "strategy": "stress",
  "vus": 10,
  "max_vus": 200,
  "duration": "10m"
}
```

### Spike Test
Sudden traffic spikes to test system resilience.

**When to use:**
- Test auto-scaling
- Verify rate limiting
- Check error handling

**Configuration:**
```json
{
  "strategy": "spike",
  "vus": 20,
  "max_vus": 200,
  "duration": "5m"
}
```

### Soak Test
Extended duration at constant load to find memory leaks.

**When to use:**
- Long-term stability testing
- Memory leak detection
- Resource leak identification

**Configuration:**
```json
{
  "strategy": "soak",
  "vus": 30,
  "duration": "1h"
}
```

## 🔧 Common Scenarios

### Testing a REST API

```javascript
// In UI:
Type: REST API (HTTP)
Strategy: Load Test
Base URL: https://api.yourservice.com
Endpoint: /api/v1/users
Method: GET
Duration: 5m
VUs: 50
```

### Testing gRPC Service

```javascript
// In UI:
Type: gRPC (with Proto)
Strategy: Stress Test
Host/IP: grpc.yourservice.com
Port: 50051
Service Name: UserService
Method: GetUser
Duration: 10m
VUs: 10
Max VUs: 100
```

### Testing RabbitMQ Events

```javascript
// In UI:
Type: RabbitMQ (Async/Event)
Strategy: Load Test
Host/IP: rabbitmq.yourservice.com
Port: 5672
Username: your-user
Password: your-pass
Exchange: events
Queue: user_events
Routing Key: user.created
Duration: 3m
VUs: 30
```

## 🐛 Troubleshooting

### Dashboard Not Loading
- Ensure test is running
- Check port 5665 is accessible
- Try refreshing the page

### Test Fails Immediately
- Verify target URL/host is accessible
- Check credentials (RabbitMQ, API keys)
- Review error message in UI

### High Error Rates
- Reduce VUs to avoid overwhelming target
- Increase think time in custom scripts
- Check target system health

## 📚 Next Steps

- Read the full [README.md](README.md)
- Check [API.md](API.md) for API reference
- Review [K6_EXTENSIONS.md](K6_EXTENSIONS.md) for extensions
- See [examples/](examples/) for more configurations

## 💡 Tips

1. **Start Small**: Begin with low VUs and short duration
2. **Monitor Target**: Watch your target system's resources
3. **Use Stages**: Ramp up gradually to avoid sudden load
4. **Set Thresholds**: Define success criteria for your tests
5. **Review Metrics**: Analyze p95/p99 response times, not just averages

---

Need help? Check the documentation or open an issue!

