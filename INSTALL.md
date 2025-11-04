# Installation Guide

## Prerequisites

Before installing the Load Test Orchestrator, ensure you have:

- **Go 1.21 or later**
- **Node.js 16 or later** (for UI)
- **Git**
- **Docker** (optional, for containerized deployment)

## Installation Methods

### Method 1: Local Installation (Recommended for Development)

#### Step 1: Clone the Repository

```bash
git clone <your-repo-url>
cd load-test-orchestrator
```

#### Step 2: Build k6 with Extensions

The orchestrator requires k6 with specific extensions. Build it using:

```bash
# Make the script executable
chmod +x build-k6.sh

# Run the build script
./build-k6.sh
```

This will create a `k6` binary in the current directory with:
- xk6-dashboard (live metrics dashboard)
- xk6-exec (execution control)
- xk6-grpc (enhanced gRPC support)
- xk6-output-prometheus-remote (Prometheus integration)

#### Step 3: Move k6 to System Path (Optional)

```bash
# Move to system-wide location
sudo mv ./k6 /usr/local/bin/k6

# Verify installation
k6 version
```

Or set the environment variable:

```bash
export K6_BINARY_PATH=$(pwd)/k6
```

#### Step 4: Install Go Dependencies

```bash
go mod download
```

#### Step 5: Build and Install UI

```bash
cd ui
npm install
npm run build
cd ..
```

#### Step 6: Create Required Directories

```bash
mkdir -p generated-tests reports
```

#### Step 7: Run the Orchestrator

```bash
go run .
```

Or build and run:

```bash
go build -o bin/orchestrator .
./bin/orchestrator
```

The service will be available at:
- API: http://localhost:8088
- UI: http://localhost:8088/ui
- Dashboard: http://localhost:5665 (when tests are running)

### Method 2: Using Make (Easiest)

If you have `make` installed:

```bash
# Complete setup (builds k6, installs dependencies, etc.)
make setup

# Run the application
make run

# Or build and run separately
make build
./bin/orchestrator
```

### Method 3: Docker Installation (Recommended for Production)

#### Option A: Using Docker Compose

```bash
# Build and start all services
docker-compose up -d

# View logs
docker-compose logs -f orchestrator

# Stop services
docker-compose down
```

#### Option B: Using Docker Only

```bash
# Build the image
docker build -t load-test-orchestrator:latest .

# Run the container
docker run -d \
  -p 8088:8088 \
  -p 5665:5665 \
  --name load-test-orchestrator \
  load-test-orchestrator:latest

# View logs
docker logs -f load-test-orchestrator
```

## Post-Installation Verification

### 1. Check API Health

```bash
curl http://localhost:8088/api/v1/health
```

Expected response:
```json
{
  "status": "healthy",
  "k6_available": true,
  "timestamp": "2024-01-01T12:00:00Z"
}
```

### 2. Access the UI

Open your browser and navigate to:
```
http://localhost:8088/ui
```

### 3. Run a Test

Try running a simple test via API:

```bash
curl -X POST http://localhost:8088/api/v1/run-test \
  -H "Content-Type: application/json" \
  -d '{
    "config": {
      "name": "Health Check Test",
      "type": "http",
      "duration": "10s",
      "vus": 5,
      "target": {
        "base_url": "https://httpbin.org",
        "endpoints": [{"method": "GET", "path": "/get"}]
      }
    }
  }'
```

## Configuration

### Environment Variables

Create a `.env` file in the project root (optional):

```bash
SERVER_ADDRESS=:8088
K6_BINARY_PATH=/usr/local/bin/k6
DASHBOARD_PORT=5665
TEST_SCRIPTS_DIR=./generated-tests
TEMPLATES_DIR=./templates
REPORTS_DIR=./reports
```

### For Production

1. **Set proper CORS origins** in `internal/config/config.go`
2. **Use environment-specific configurations**
3. **Enable TLS/SSL** for API endpoints
4. **Set up monitoring** (Prometheus, Grafana)
5. **Configure resource limits** in Docker

## Testing RabbitMQ Support

If you want to test RabbitMQ load testing:

```bash
# Start RabbitMQ with docker-compose
docker-compose up -d rabbitmq

# Access RabbitMQ Management UI
open http://localhost:15672
# Username: guest
# Password: guest
```

## Upgrading

### Local Installation

```bash
git pull origin main
make setup
make build
```

### Docker Installation

```bash
docker-compose down
docker-compose pull
docker-compose up -d
```

## Troubleshooting

### k6 Build Fails

If the k6 build fails:

```bash
# Ensure Go is properly installed
go version

# Clean Go cache
go clean -cache -modcache

# Try building manually
go install go.k6.io/xk6/cmd/xk6@latest
xk6 build --with github.com/grafana/xk6-dashboard@latest
```

### Port Already in Use

If ports 8088 or 5665 are already in use:

```bash
# Find the process using the port
lsof -i :8088
lsof -i :5665

# Kill the process or change the port in config
export SERVER_ADDRESS=:8089
```

### UI Not Loading

```bash
# Rebuild UI
cd ui
rm -rf node_modules build
npm install
npm run build
cd ..
```

### k6 Not Found

```bash
# Verify k6 is accessible
which k6
k6 version

# If not found, build it again
./build-k6.sh

# Or set the path explicitly
export K6_BINARY_PATH=/path/to/your/k6
```

## Uninstallation

### Local Installation

```bash
rm -rf bin/ generated-tests/ reports/ ui/build/
```

### Docker Installation

```bash
docker-compose down -v
docker rmi load-test-orchestrator:latest
```

## Next Steps

- Read the [README.md](README.md) for usage examples
- Check the [examples/](examples/) directory for sample configurations
- Configure your first load test from the UI

## Support

For issues and questions:
- Check existing issues on GitHub
- Review the documentation
- Open a new issue with detailed information

