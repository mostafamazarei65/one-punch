package executor

import (
	"bytes"
	"context"
	"fmt"
	"net"
	"os"
	"os/exec"
	"path/filepath"
	"sync"
	"text/template"

	"load-test-orchestrator/internal/config"
	"load-test-orchestrator/internal/models"
)

type K6Executor struct {
	config    *config.Config
	processes map[string]*exec.Cmd
	mu        sync.RWMutex
}

func NewK6Executor(cfg *config.Config) *K6Executor {
	return &K6Executor{
		config:    cfg,
		processes: make(map[string]*exec.Cmd),
	}
}

func (e *K6Executor) ExecuteTest(testRun *models.TestRun) error {
	var script string
	var err error

	// Check if custom script is provided
	if testRun.Config.CustomScript != "" {
		script = testRun.Config.CustomScript
	} else if testRun.Config.ScriptFile != "" {
		// Read from script file
		scriptBytes, err := os.ReadFile(testRun.Config.ScriptFile)
		if err != nil {
			return fmt.Errorf("failed to read script file: %w", err)
		}
		script = string(scriptBytes)
	} else {
		// Generate test script from template
		script, err = e.generateScript(testRun)
		if err != nil {
			return fmt.Errorf("failed to generate script: %w", err)
		}
	}

	// Write script to file
	if err := os.WriteFile(testRun.ScriptPath, []byte(script), 0644); err != nil {
		return fmt.Errorf("failed to write script: %w", err)
	}

	// Execute test
	fmt.Printf("🖥️  Executing k6 test: %s\n", testRun.ID)

	// Prepare k6 command
	ctx := context.Background()
	dashboardOut := fmt.Sprintf("web-dashboard=port=%s", e.config.DashboardPort)
	if e.config.DashboardHost != "" {
		dashboardOut = fmt.Sprintf("web-dashboard=%s", net.JoinHostPort(e.config.DashboardHost, e.config.DashboardPort))
	}
	args := []string{
		"run",
		"--out", dashboardOut,
	}

	// Add InfluxDB output if configured
	if e.config.InfluxDBURL != "" {
		influxOutput := fmt.Sprintf("experimental-prometheus-rw=url=%s/api/v1/prom/write?org=%s&bucket=%s,insecure=true",
			e.config.InfluxDBURL,
			e.config.InfluxDBOrg,
			e.config.InfluxDBBucket)
		args = append(args, "--out", influxOutput)
	}

	// Add duration if specified
	if testRun.Config.Duration != "" {
		args = append(args, "--duration", testRun.Config.Duration)
	}

	// Add VUs
	args = append(args, "--vus", fmt.Sprintf("%d", testRun.Config.VUs))

	// Add iterations if specified
	if testRun.Config.Iterations > 0 {
		args = append(args, "--iterations", fmt.Sprintf("%d", testRun.Config.Iterations))
	}

	// Add script path
	args = append(args, testRun.ScriptPath)

	// Create command
	cmd := exec.CommandContext(ctx, e.config.K6BinaryPath, args...)

	// Set output
	var stdout, stderr bytes.Buffer
	cmd.Stdout = &stdout
	cmd.Stderr = &stderr

	// Store process
	e.mu.Lock()
	e.processes[testRun.ID] = cmd
	e.mu.Unlock()

	// Execute
	if err := cmd.Run(); err != nil {
		e.mu.Lock()
		delete(e.processes, testRun.ID)
		e.mu.Unlock()

		return fmt.Errorf("k6 execution failed: %w\nStderr: %s\nStdout: %s",
			err, stderr.String(), stdout.String())
	}

	// Clean up
	e.mu.Lock()
	delete(e.processes, testRun.ID)
	e.mu.Unlock()

	return nil
}

func (e *K6Executor) StopTest(testID string) error {
	e.mu.Lock()
	cmd, exists := e.processes[testID]
	e.mu.Unlock()

	if !exists {
		return fmt.Errorf("test not found (ID: %s)", testID)
	}

	// Kill the process
	if cmd.Process != nil {
		if err := cmd.Process.Kill(); err != nil {
			return fmt.Errorf("failed to kill process: %w", err)
		}
	}

	e.mu.Lock()
	delete(e.processes, testID)
	e.mu.Unlock()

	return nil
}

func (e *K6Executor) CheckK6Available() bool {
	cmd := exec.Command(e.config.K6BinaryPath, "version")
	return cmd.Run() == nil
}

func (e *K6Executor) generateScript(testRun *models.TestRun) (string, error) {
	var templatePath string

	// Prepare config with strategy-based stages and thresholds if not provided
	config := testRun.Config

	// Apply strategy-based configuration
	if config.Strategy != "" && len(config.Stages) == 0 {
		config.Stages = GetStagesForStrategy(config.Strategy, config.VUs, config.MaxVUs, config.Duration)
	}

	if config.Strategy != "" && len(config.Thresholds) == 0 {
		config.Thresholds = GetThresholdsForStrategy(config.Strategy, config.Type)
	}

	// Build full addresses from host:port if needed
	if config.Target.GRPCHost != "" && config.Target.GRPCPort != "" {
		config.Target.GRPCAddress = fmt.Sprintf("%s:%s", config.Target.GRPCHost, config.Target.GRPCPort)
	}

	if config.Target.RabbitMQHost != "" && config.Target.RabbitMQPort != "" {
		user := config.Target.RabbitMQUser
		pass := config.Target.RabbitMQPass
		if user == "" {
			user = "guest"
		}
		if pass == "" {
			pass = "guest"
		}
		config.Target.AMQPURL = fmt.Sprintf("amqp://%s:%s@%s:%s/", user, pass, config.Target.RabbitMQHost, config.Target.RabbitMQPort)
	}

	// Handle single endpoint
	if config.Target.Endpoint != "" && len(config.Target.Endpoints) == 0 {
		config.Target.Endpoints = []models.Endpoint{
			{
				Method: "GET",
				Path:   config.Target.Endpoint,
				Weight: 1,
			},
		}
	}

	switch testRun.Config.Type {
	case models.TestTypeHTTP:
		templatePath = filepath.Join(e.config.TemplatesDir, "http.js.tmpl")
	case models.TestTypeGRPC:
		templatePath = filepath.Join(e.config.TemplatesDir, "grpc.js.tmpl")
	case models.TestTypeRabbitMQ:
		templatePath = filepath.Join(e.config.TemplatesDir, "rabbitmq.js.tmpl")
	case models.TestTypeCustom:
		// For custom tests, use the provided script directly
		return testRun.Config.Target.CustomScript, nil
	default:
		return "", fmt.Errorf("unsupported test type: %s", testRun.Config.Type)
	}

	// Read template
	tmplContent, err := os.ReadFile(templatePath)
	if err != nil {
		return "", fmt.Errorf("failed to read template: %w", err)
	}

	// Parse and execute template
	tmpl, err := template.New("test").Parse(string(tmplContent))
	if err != nil {
		return "", fmt.Errorf("failed to parse template: %w", err)
	}

	var buf bytes.Buffer
	if err := tmpl.Execute(&buf, config); err != nil {
		return "", fmt.Errorf("failed to execute template: %w", err)
	}

	return buf.String(), nil
}
