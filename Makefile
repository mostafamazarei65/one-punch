.PHONY: help build run test clean docker-build docker-up docker-down k6-build ui-install ui-build

help: ## Show this help
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-20s\033[0m %s\n", $$1, $$2}'

build: ## Build the Go application
	go build -o bin/orchestrator .

run: ## Run the application locally
	go run .

test: ## Run tests
	go test -v ./...

clean: ## Clean build artifacts
	rm -rf bin/ generated-tests/* reports/*

# K6 with extensions
k6-build: ## Build k6 with required extensions
	@echo "Building k6 with extensions..."
	@command -v xk6 >/dev/null 2>&1 || { echo "xk6 not found. Installing..."; go install go.k6.io/xk6/cmd/xk6@latest; }
	xk6 build \
		--with github.com/grafana/xk6-dashboard@latest \
		--with github.com/grafana/xk6-exec@latest \
		--with github.com/szkiba/xk6-grpc@latest \
		--with github.com/grafana/xk6-output-prometheus-remote@latest \
		--output ./bin/k6
	@echo "k6 built successfully at ./bin/k6"

# UI commands
ui-install: ## Install UI dependencies
	cd ui && npm install

ui-build: ui-install ## Build UI for production
	cd ui && npm run build

ui-dev: ## Run UI in development mode
	cd ui && npm start

# Docker commands
docker-build: ## Build Docker image
	docker build -t load-test-orchestrator:latest .

docker-up: ## Start services with docker-compose
	docker-compose up -d

docker-down: ## Stop services
	docker-compose down

docker-logs: ## View logs
	docker-compose logs -f

docker-rebuild: ## Rebuild and restart services
	docker-compose down
	docker-compose build --no-cache
	docker-compose up -d

# Development
dev: ## Run in development mode
	@echo "Starting development server..."
	@command -v air >/dev/null 2>&1 || { echo "Installing air..."; go install github.com/cosmtrek/air@latest; }
	air

deps: ## Download dependencies
	go mod download
	go mod tidy

# Deployment
deploy: ui-build build ## Build everything for deployment
	@echo "Build complete. Ready for deployment."

# Setup
setup: ## Setup development environment
	@echo "Setting up development environment..."
	go mod download
	mkdir -p generated-tests reports bin
	@command -v xk6 >/dev/null 2>&1 || go install go.k6.io/xk6/cmd/xk6@latest
	$(MAKE) k6-build
	@echo "Setup complete!"

