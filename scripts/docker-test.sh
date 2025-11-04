#!/bin/bash

# Test Docker setup

set -e

echo "🧪 Testing Docker setup..."
echo ""

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
  echo "❌ Docker is not running"
  exit 1
fi
echo "✅ Docker is running"

# Build the image
echo ""
echo "📦 Building image..."
docker-compose build orchestrator

# Start services
echo ""
echo "🚀 Starting services..."
docker-compose up -d

# Wait for services to be ready
echo ""
echo "⏳ Waiting for services to be ready..."
sleep 10

# Check orchestrator health
echo ""
echo "🔍 Checking orchestrator health..."
if curl -f http://localhost:8088/api/v1/health > /dev/null 2>&1; then
  echo "✅ Orchestrator is healthy"
else
  echo "❌ Orchestrator health check failed"
  docker-compose logs orchestrator
  exit 1
fi

# Check k6 availability
echo ""
echo "🔍 Checking k6..."
if docker-compose exec -T orchestrator k6 version > /dev/null 2>&1; then
  echo "✅ k6 is available"
  docker-compose exec -T orchestrator k6 version
else
  echo "❌ k6 check failed"
  exit 1
fi

# Check RabbitMQ
echo ""
echo "🔍 Checking RabbitMQ..."
if curl -f http://localhost:15672 > /dev/null 2>&1; then
  echo "✅ RabbitMQ is accessible"
else
  echo "⚠️  RabbitMQ not accessible (this is optional)"
fi

echo ""
echo "✅ All tests passed!"
echo ""
echo "Services running:"
docker-compose ps
echo ""
echo "Access:"
echo "  UI:           http://localhost:8088/ui"
echo "  API:          http://localhost:8088/api/v1"
echo "  k6 Dashboard: http://localhost:5665 (when tests run)"
echo "  RabbitMQ UI:  http://localhost:15672 (guest/guest)"
echo ""
echo "To stop:"
echo "  docker-compose down"

