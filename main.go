package main

import (
	"log"
	"os"

	"load-test-orchestrator/internal/api"
	"load-test-orchestrator/internal/config"
)

func main() {
	// Load configuration
	cfg := config.LoadConfig()

	// Ensure required directories exist
	if err := os.MkdirAll(cfg.TestScriptsDir, 0755); err != nil {
		log.Fatalf("Failed to create test scripts directory: %v", err)
	}
	if err := os.MkdirAll(cfg.ReportsDir, 0755); err != nil {
		log.Fatalf("Failed to create reports directory: %v", err)
	}

	// Start API server
	server := api.NewServer(cfg)
	log.Printf("Starting Load Test Orchestrator API on %s", cfg.ServerAddress)
	if err := server.Run(); err != nil {
		log.Fatalf("Failed to start server: %v", err)
	}
}

