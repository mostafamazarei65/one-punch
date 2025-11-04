#!/bin/bash

# Complete Stack Startup Script
# Starts Backend + Frontend + RabbitMQ

set -e

echo "🚀 Starting Load Test Orchestrator - Complete Stack"
echo "=================================================="
echo ""

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker is not running. Please start Docker first."
    exit 1
fi

echo "✅ Docker is running"
echo ""

# Build and start all services
echo "📦 Building and starting services..."
echo "   - Backend API (Go + k6)"
echo "   - Frontend (React + Nginx)"
echo "   - RabbitMQ (Message Queue)"
echo "   - InfluxDB (Metrics Storage)"
echo ""

docker-compose up -d --build

echo ""
echo "⏳ Waiting for services to be ready..."
sleep 10

# Check services
echo ""
echo "🔍 Checking services..."

# Check backend
if curl -f -s http://localhost:8088/api/v1/health > /dev/null; then
    echo "✅ Backend API:  http://localhost:8088"
else
    echo "⚠️  Backend API: Starting..."
fi

# Check frontend
if curl -f -s http://localhost:3000 > /dev/null; then
    echo "✅ Frontend UI:  http://localhost:3000"
else
    echo "⚠️  Frontend UI: Starting..."
fi

# Check RabbitMQ
if curl -f -s http://localhost:15672 > /dev/null; then
    echo "✅ RabbitMQ:     http://localhost:15672 (guest/guest)"
else
    echo "⚠️  RabbitMQ:    Starting..."
fi

echo ""
echo "🎉 Load Test Orchestrator is running!"
echo ""
echo "📍 Access Points:"
echo "   Frontend UI:      http://localhost:3000"
echo "   Backend API:      http://localhost:8088/api/v1"
echo "   API Health:       http://localhost:8088/api/v1/health"
echo "   k6 Dashboard:     http://localhost:5665 (during tests)"
echo "   RabbitMQ UI:      http://localhost:15672 (guest/guest)"
echo "   InfluxDB UI:      http://localhost:8086 (admin/adminpassword)"
echo ""
echo "📊 View logs:"
echo "   docker-compose logs -f"
echo ""
echo "🛑 Stop services:"
echo "   docker-compose down"
echo ""
echo "💡 Tip: All test metrics are now persisted to InfluxDB!"
echo "   Connect your existing Grafana to http://localhost:8086"
echo "   See INFLUXDB_SETUP.md for configuration details."
echo ""
echo "Happy Load Testing! 🚀"

