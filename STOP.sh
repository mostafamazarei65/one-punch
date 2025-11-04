#!/bin/bash

# Stop all services

echo "🛑 Stopping Load Test Orchestrator services..."
docker-compose down

echo ""
echo "✅ All services stopped"
echo ""
echo "To remove volumes as well:"
echo "  docker-compose down -v"

