# Simple Dockerfile using prebuilt k6
# Use this if the Go proxy is having issues

# Build stage for Go application
FROM golang:1.23-alpine AS go-builder

WORKDIR /app

# Copy source code WITH vendor directory
COPY . .

# Build using vendored dependencies (no download needed!)
RUN CGO_ENABLED=0 GOOS=linux go build -mod=vendor -o orchestrator .

# Final stage
FROM alpine:latest

RUN apk --no-cache add ca-certificates tzdata curl

WORKDIR /app

# Download prebuilt k6 binary - AUTO-DETECT ARCHITECTURE
RUN ARCH=$(uname -m) && \
    if [ "$ARCH" = "x86_64" ]; then ARCH="amd64"; fi && \
    if [ "$ARCH" = "aarch64" ]; then ARCH="arm64"; fi && \
    echo "Downloading k6 for architecture: $ARCH" && \
    curl -L https://github.com/grafana/k6/releases/download/v0.54.0/k6-v0.54.0-linux-${ARCH}.tar.gz | tar xz --strip-components=1

# Copy Go application
COPY --from=go-builder /app/orchestrator .

# Copy templates
COPY templates ./templates

# Copy placeholder UI
COPY ui/public/index-placeholder.html /tmp/index.html

# Create directories and setup UI
RUN mkdir -p /app/generated-tests /app/reports /app/ui/build && \
    cp /tmp/index.html /app/ui/build/index.html

EXPOSE 8081 5665

ENV K6_BINARY_PATH=/app/k6
ENV SERVER_ADDRESS=0.0.0.0:8088
ENV DASHBOARD_PORT=0.0.0.0:5665

CMD ["./orchestrator"]

