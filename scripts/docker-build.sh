#!/bin/bash

# Build Docker image for Load Test Orchestrator

set -e

VERSION=${1:-latest}
IMAGE_NAME="load-test-orchestrator"

echo "🐳 Building Docker image: $IMAGE_NAME:$VERSION"
echo ""

# Enable BuildKit for faster builds
export DOCKER_BUILDKIT=1

# Build the image
docker build \
  --tag "$IMAGE_NAME:$VERSION" \
  --tag "$IMAGE_NAME:latest" \
  --build-arg BUILDKIT_INLINE_CACHE=1 \
  .

echo ""
echo "✅ Build complete!"
echo ""
echo "Image: $IMAGE_NAME:$VERSION"
echo "Size: $(docker images $IMAGE_NAME:$VERSION --format "{{.Size}}")"
echo ""
echo "To run:"
echo "  docker run -d -p 8088:8088 -p 5665:5665 $IMAGE_NAME:$VERSION"
echo ""
echo "Or use docker-compose:"
echo "  docker-compose up -d"

