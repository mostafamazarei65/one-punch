#!/bin/bash

# Build all Docker images for Load Test Orchestrator
# This creates centralized images for backend and frontend

set -e

echo "🐳 Building Load Test Orchestrator - All Services"
echo "=================================================="
echo ""

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Version
VERSION=${1:-latest}

echo -e "${BLUE}📦 Building Backend API...${NC}"
docker build -f Dockerfile.simple -t loadtest-backend:$VERSION -t loadtest-backend:latest .
echo -e "${GREEN}✅ Backend built successfully${NC}"
echo ""

echo -e "${BLUE}📦 Building Frontend UI...${NC}"
docker build -f ui/Dockerfile -t loadtest-frontend:$VERSION -t loadtest-frontend:latest ./ui
echo -e "${GREEN}✅ Frontend built successfully${NC}"
echo ""

echo -e "${GREEN}🎉 All images built successfully!${NC}"
echo ""
echo "Images created:"
echo "  • loadtest-backend:$VERSION"
echo "  • loadtest-frontend:$VERSION"
echo ""
echo "To run with docker-compose:"
echo "  docker-compose up -d"
echo ""
echo "To run manually:"
echo "  # Start backend"
echo "  docker run -d -p 8088:8088 -p 5665:5665 --name backend loadtest-backend:latest"
echo ""
echo "  # Start frontend"
echo "  docker run -d -p 3000:80 --name frontend --link backend loadtest-frontend:latest"
echo ""
echo "Access:"
echo "  • Frontend UI:  http://localhost:3000"
echo "  • Backend API:  http://localhost:8088"
echo "  • k6 Dashboard: http://localhost:5665 (during tests)"

