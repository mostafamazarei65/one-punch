#!/bin/bash

# Build k6 with required extensions for the load test orchestrator
# This script builds k6 with xk6-dashboard, xk6-exec, xk6-grpc, and xk6-rabbit

set -e

echo "🔧 Building k6 with extensions..."

# Check if xk6 is installed
if ! command -v xk6 &> /dev/null; then
    echo "📦 xk6 not found. Installing..."
    go install go.k6.io/xk6/cmd/xk6@latest
fi

# Build k6 with extensions
echo "🚀 Building k6 with the following extensions:"
echo "  - xk6-dashboard (live dashboard)"
echo "  - xk6-exec (execution control)"
echo "  - xk6-grpc (gRPC support)"
echo "  - xk6-output-prometheus-remote (Prometheus export)"
echo ""

xk6 build \
    --with github.com/grafana/xk6-dashboard@latest \
    --with github.com/grafana/xk6-exec@latest \
    --with github.com/szkiba/xk6-grpc@latest \
    --with github.com/grafana/xk6-output-prometheus-remote@latest \
    --output ./k6

echo ""
echo "✅ k6 built successfully!"
echo "📍 Binary location: ./k6"
echo ""
echo "To use this k6 binary:"
echo "  export K6_BINARY_PATH=$(pwd)/k6"
echo "  or"
echo "  sudo mv ./k6 /usr/local/bin/k6"
echo ""
echo "Verify installation:"
echo "  ./k6 version"

