package handlers

import (
	"fmt"
	"net"
	"net/http"
	"path/filepath"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"

	"load-test-orchestrator/internal/config"
	"load-test-orchestrator/internal/executor"
	"load-test-orchestrator/internal/models"
	"load-test-orchestrator/internal/storage"
)

type TestHandler struct {
	config   *config.Config
	storage  *storage.TestStorage
	executor *executor.K6Executor
}

func NewTestHandler(cfg *config.Config) *TestHandler {
	return &TestHandler{
		config:   cfg,
		storage:  storage.NewTestStorage(),
		executor: executor.NewK6Executor(cfg),
	}
}

func (h *TestHandler) RunTest(c *gin.Context) {
	var req models.RunTestRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Validate test configuration
	if err := h.validateTestConfig(&req.Config); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Create test run
	testID := uuid.New().String()
	testRun := &models.TestRun{
		ID:         testID,
		Config:     req.Config,
		Status:     models.TestStatusPending,
		StartTime:  time.Now(),
		ScriptPath: filepath.Join(h.config.TestScriptsDir, fmt.Sprintf("%s.js", testID)),
	}

	// Store test run
	h.storage.Store(testRun)

	// Generate dashboard URL
	dashboardURL := h.buildDashboardURL(c)
	testRun.DashboardURL = dashboardURL

	// Execute test asynchronously
	go h.executeTest(testRun)

	c.JSON(http.StatusOK, models.RunTestResponse{
		TestID:       testID,
		Status:       string(models.TestStatusRunning),
		DashboardURL: dashboardURL,
		Message:      "Test execution started successfully",
	})
}

func (h *TestHandler) GetTestStatus(c *gin.Context) {
	testID := c.Param("id")

	testRun, exists := h.storage.Get(testID)
	if !exists {
		c.JSON(http.StatusNotFound, gin.H{"error": "Test not found"})
		return
	}

	var duration string
	if testRun.EndTime != nil {
		duration = testRun.EndTime.Sub(testRun.StartTime).String()
	} else if testRun.Status == models.TestStatusRunning {
		duration = time.Since(testRun.StartTime).String()
	}

	c.JSON(http.StatusOK, models.TestStatusResponse{
		TestID:       testRun.ID,
		Status:       testRun.Status,
		DashboardURL: testRun.DashboardURL,
		StartTime:    testRun.StartTime,
		EndTime:      testRun.EndTime,
		Duration:     duration,
		Metrics:      testRun.Metrics,
		Error:        testRun.Error,
	})
}

func (h *TestHandler) StopTest(c *gin.Context) {
	testID := c.Param("id")

	if err := h.executor.StopTest(testID); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	testRun, _ := h.storage.Get(testID)
	now := time.Now()
	testRun.EndTime = &now
	testRun.Status = models.TestStatusStopped
	h.storage.Store(testRun)

	c.JSON(http.StatusOK, gin.H{"message": "Test stopped successfully"})
}

func (h *TestHandler) ListTests(c *gin.Context) {
	tests := h.storage.List()
	c.JSON(http.StatusOK, gin.H{"tests": tests})
}

func (h *TestHandler) GetTestDetails(c *gin.Context) {
	testID := c.Param("id")

	testRun, exists := h.storage.Get(testID)
	if !exists {
		c.JSON(http.StatusNotFound, gin.H{"error": "Test not found"})
		return
	}

	c.JSON(http.StatusOK, testRun)
}

func (h *TestHandler) ListTemplates(c *gin.Context) {
	templates := []map[string]interface{}{
		{
			"type":        "http",
			"name":        "HTTP Load Test",
			"description": "Standard HTTP/REST API load testing",
		},
		{
			"type":        "grpc",
			"name":        "gRPC Streaming Test",
			"description": "gRPC service testing with streaming support",
		},
		{
			"type":        "rabbitmq",
			"name":        "RabbitMQ Load Test",
			"description": "Message queue load testing via AMQP",
		},
		{
			"type":        "custom",
			"name":        "Custom Async Flow",
			"description": "Custom asynchronous workflow testing",
		},
	}

	c.JSON(http.StatusOK, gin.H{"templates": templates})
}

func (h *TestHandler) HealthCheck(c *gin.Context) {
	// Check k6 binary
	k6Available := h.executor.CheckK6Available()

	health := gin.H{
		"status":        "healthy",
		"k6_available":  k6Available,
		"timestamp":     time.Now().Format(time.RFC3339),
		"dashboard_url": h.buildDashboardURL(c),
	}

	if !k6Available {
		health["status"] = "degraded"
		health["warning"] = "k6 binary not found"
	}

	c.JSON(http.StatusOK, health)
}

func (h *TestHandler) buildDashboardURL(c *gin.Context) string {
	if h.config.DashboardPublicURL != "" {
		return h.config.DashboardPublicURL
	}

	scheme := "http"
	if forwardedProto := firstHeaderValue(c.Request.Header.Get("X-Forwarded-Proto")); forwardedProto != "" {
		scheme = forwardedProto
	} else if c.Request.TLS != nil {
		scheme = "https"
	}

	if forwarded := parseForwardedHeader(c.Request.Header.Get("Forwarded")); forwarded.proto != "" {
		scheme = forwarded.proto
	}

	if h.config.DashboardPublicHost != "" {
		overrideScheme := scheme
		if h.config.DashboardPublicScheme != "" {
			overrideScheme = h.config.DashboardPublicScheme
		}

		overridePort := h.config.DashboardPublicPort
		if overridePort == "" {
			overridePort = h.config.DashboardPort
		}

		return assembleURL(overrideScheme, h.config.DashboardPublicHost, overridePort)
	}

	host := firstHeaderValue(c.Request.Header.Get("X-Forwarded-Host"))
	if host == "" {
		host = c.Request.Host
	}

	externalPort := firstHeaderValue(c.Request.Header.Get("X-Forwarded-Port"))

	if forwarded := parseForwardedHeader(c.Request.Header.Get("Forwarded")); forwarded.host != "" || forwarded.port != "" {
		if forwarded.host != "" {
			host = forwarded.host
		}
		if forwarded.port != "" {
			externalPort = forwarded.port
		}
	}

	hostname := host
	if parsedHost, parsedPort, err := net.SplitHostPort(host); err == nil && parsedHost != "" {
		hostname = parsedHost
		if externalPort == "" {
			externalPort = parsedPort
		}
	}

	port := externalPort
	if port == "" {
		port = h.config.DashboardPort
	}

	if port == "" || port == "80" || port == "443" {
		return fmt.Sprintf("%s://%s", scheme, hostname)
	}

	return fmt.Sprintf("%s://%s:%s", scheme, hostname, port)
}

type forwardedInfo struct {
	host  string
	port  string
	proto string
}

func parseForwardedHeader(value string) forwardedInfo {
	var info forwardedInfo
	if value == "" {
		return info
	}

	entries := strings.Split(value, ",")
	for _, entry := range entries {
		entry = strings.TrimSpace(entry)
		if entry == "" {
			continue
		}

		var hostCandidate, protoCandidate, portCandidate string
		params := strings.Split(entry, ";")
		for _, param := range params {
			param = strings.TrimSpace(param)
			if param == "" {
				continue
			}

			lower := strings.ToLower(param)
			switch {
			case strings.HasPrefix(lower, "host="):
				hostCandidate = strings.Trim(param[len("host="):], "\"")
			case strings.HasPrefix(lower, "proto="):
				protoCandidate = strings.Trim(param[len("proto="):], "\"")
			case strings.HasPrefix(lower, "port="):
				portCandidate = strings.Trim(param[len("port="):], "\"")
			}
		}

		if hostCandidate != "" {
			info.host = hostCandidate
			if parsedHost, parsedPort, err := net.SplitHostPort(hostCandidate); err == nil {
				info.host = parsedHost
				if portCandidate == "" {
					portCandidate = parsedPort
				}
			}
		}

		if protoCandidate != "" {
			info.proto = protoCandidate
		}

		if portCandidate != "" {
			info.port = portCandidate
		}

		if info.host != "" || info.proto != "" || info.port != "" {
			break
		}
	}

	return info
}

func assembleURL(scheme, host, port string) string {
	if port == "" || port == "80" || port == "443" {
		return fmt.Sprintf("%s://%s", scheme, host)
	}
	return fmt.Sprintf("%s://%s:%s", scheme, host, port)
}

func firstHeaderValue(header string) string {
	if header == "" {
		return ""
	}
	parts := strings.Split(header, ",")
	return strings.TrimSpace(parts[0])
}

func (h *TestHandler) validateTestConfig(cfg *models.TestConfig) error {
	if cfg.Name == "" {
		return fmt.Errorf("test name is required")
	}
	if cfg.Duration == "" {
		return fmt.Errorf("duration is required")
	}
	if cfg.VUs < 1 {
		return fmt.Errorf("at least 1 virtual user is required")
	}

	switch cfg.Type {
	case models.TestTypeHTTP:
		if cfg.Target.BaseURL == "" {
			return fmt.Errorf("base_url is required for HTTP tests")
		}
	case models.TestTypeGRPC:
		if cfg.Target.GRPCAddress == "" {
			return fmt.Errorf("grpc_address is required for gRPC tests")
		}
	case models.TestTypeRabbitMQ:
		if cfg.Target.AMQPURL == "" {
			return fmt.Errorf("amqp_url is required for RabbitMQ tests")
		}
	case models.TestTypeCustom:
		if cfg.Target.CustomScript == "" {
			return fmt.Errorf("custom_script is required for custom tests")
		}
	default:
		return fmt.Errorf("unsupported test type: %s", cfg.Type)
	}

	return nil
}

func (h *TestHandler) executeTest(testRun *models.TestRun) {
	testRun.Status = models.TestStatusRunning
	h.storage.Store(testRun)

	// Execute the test
	err := h.executor.ExecuteTest(testRun)

	now := time.Now()
	testRun.EndTime = &now

	if err != nil {
		testRun.Status = models.TestStatusFailed
		testRun.Error = err.Error()
	} else {
		testRun.Status = models.TestStatusCompleted
	}

	h.storage.Store(testRun)
}
