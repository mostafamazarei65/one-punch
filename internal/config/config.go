package config

import (
	"net"
	"os"
	"path/filepath"
	"strings"
)

type Config struct {
	ServerAddress         string
	K6BinaryPath          string
	TestScriptsDir        string
	TemplatesDir          string
	ReportsDir            string
	DashboardPort         string
	DashboardHost         string
	DashboardPublicURL    string
	DashboardPublicHost   string
	DashboardPublicPort   string
	DashboardPublicScheme string
	AllowedOrigins        []string
	InfluxDBURL           string
	InfluxDBToken         string
	InfluxDBOrg           string
	InfluxDBBucket        string
}

func LoadConfig() *Config {
	workDir, _ := os.Getwd()

	dashboardHost := getEnv("DASHBOARD_HOST", "")
	dashboardPort := getEnv("DASHBOARD_PORT", "5665")
	dashboardPublicURL := getEnv("DASHBOARD_PUBLIC_URL", "")
	dashboardPublicHost := getEnv("DASHBOARD_PUBLIC_HOST", "")
	dashboardPublicPort := getEnv("DASHBOARD_PUBLIC_PORT", "")
	dashboardPublicScheme := getEnv("DASHBOARD_PUBLIC_SCHEME", "")

	if strings.Contains(dashboardPort, ":") {
		if host, port, err := net.SplitHostPort(dashboardPort); err == nil {
			if dashboardHost == "" && host != "" {
				dashboardHost = host
			}
			dashboardPort = port
		}
	}

	if dashboardHost == "" {
		dashboardHost = "0.0.0.0"
	}

	return &Config{
		ServerAddress:         getEnv("SERVER_ADDRESS", ":8088"),
		K6BinaryPath:          getEnv("K6_BINARY_PATH", "k6"),
		TestScriptsDir:        getEnv("TEST_SCRIPTS_DIR", filepath.Join(workDir, "generated-tests")),
		TemplatesDir:          getEnv("TEMPLATES_DIR", filepath.Join(workDir, "templates")),
		ReportsDir:            getEnv("REPORTS_DIR", filepath.Join(workDir, "reports")),
		DashboardPort:         dashboardPort,
		DashboardHost:         dashboardHost,
		DashboardPublicURL:    dashboardPublicURL,
		DashboardPublicHost:   dashboardPublicHost,
		DashboardPublicPort:   dashboardPublicPort,
		DashboardPublicScheme: dashboardPublicScheme,
		AllowedOrigins:        []string{"*"}, // Configure for production
		InfluxDBURL:           getEnv("INFLUXDB_URL", "http://influxdb:8086"),
		InfluxDBToken:         getEnv("INFLUXDB_TOKEN", "my-super-secret-auth-token"),
		InfluxDBOrg:           getEnv("INFLUXDB_ORG", "loadtest"),
		InfluxDBBucket:        getEnv("INFLUXDB_BUCKET", "k6"),
	}
}

func getEnv(key, defaultValue string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return defaultValue
}
