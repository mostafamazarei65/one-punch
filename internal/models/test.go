package models

import "time"

type TestType string

const (
	TestTypeHTTP     TestType = "http"
	TestTypeGRPC     TestType = "grpc"
	TestTypeRabbitMQ TestType = "rabbitmq"
	TestTypeCustom   TestType = "custom"
)

type TestStrategy string

const (
	TestStrategyLoad   TestStrategy = "load"   // Constant load
	TestStrategyStress TestStrategy = "stress" // Increasing load to breaking point
	TestStrategySpike  TestStrategy = "spike"  // Sudden traffic spikes
	TestStrategySoak   TestStrategy = "soak"   // Extended duration test
)

type TestStatus string

const (
	TestStatusPending   TestStatus = "pending"
	TestStatusRunning   TestStatus = "running"
	TestStatusCompleted TestStatus = "completed"
	TestStatusFailed    TestStatus = "failed"
	TestStatusStopped   TestStatus = "stopped"
)

type TestConfig struct {
	Name         string                 `json:"name" binding:"required"`
	Type         TestType               `json:"type" binding:"required"`
	Strategy     TestStrategy           `json:"strategy,omitempty"`          // load, stress, spike, soak
	Duration     string                 `json:"duration" binding:"required"` // e.g., "30s", "5m"
	VUs          int                    `json:"vus" binding:"required"`      // Virtual Users
	MaxVUs       int                    `json:"max_vus,omitempty"`           // Max VUs for stress test
	Iterations   int                    `json:"iterations,omitempty"`
	Stages       []Stage                `json:"stages,omitempty"`
	Target       TargetConfig           `json:"target" binding:"required"`
	Options      map[string]interface{} `json:"options,omitempty"`
	Thresholds   map[string][]string    `json:"thresholds,omitempty"`
	CustomScript string                 `json:"custom_script,omitempty"` // Raw k6 script content
	ScriptFile   string                 `json:"script_file,omitempty"`   // Path to uploaded script
}

type Stage struct {
	Duration string `json:"duration" binding:"required"`
	Target   int    `json:"target" binding:"required"`
}

type TargetConfig struct {
	// HTTP/REST
	BaseURL   string            `json:"base_url,omitempty"`
	Endpoint  string            `json:"endpoint,omitempty"`  // Single endpoint path
	Endpoints []Endpoint        `json:"endpoints,omitempty"` // Multiple endpoints
	Headers   map[string]string `json:"headers,omitempty"`

	// Authentication (HTTP/REST & gRPC)
	AuthType      string `json:"auth_type,omitempty"`       // none, apikey, bearer, basic
	APIKey        string `json:"api_key,omitempty"`         // API Key value
	APIKeyHeader  string `json:"api_key_header,omitempty"`  // Header name for API key (default: X-API-Key)
	BearerToken   string `json:"bearer_token,omitempty"`    // Bearer token for Authorization header
	BasicAuthUser string `json:"basic_auth_user,omitempty"` // Basic auth username
	BasicAuthPass string `json:"basic_auth_pass,omitempty"` // Basic auth password

	// gRPC
	GRPCHost    string       `json:"grpc_host,omitempty"`    // IP or hostname
	GRPCPort    string       `json:"grpc_port,omitempty"`    // Port number
	GRPCAddress string       `json:"grpc_address,omitempty"` // Full address (host:port)
	Service     string       `json:"service,omitempty"`
	Methods     []GRPCMethod `json:"methods,omitempty"`
	ProtoFile   string       `json:"proto_file,omitempty"`
	GRPCUseTLS  bool         `json:"grpc_use_tls,omitempty"` // Use TLS for gRPC

	// RabbitMQ
	RabbitMQHost string `json:"rabbitmq_host,omitempty"` // IP or hostname
	RabbitMQPort string `json:"rabbitmq_port,omitempty"` // Port number
	AMQPURL      string `json:"amqp_url,omitempty"`      // Full AMQP URL
	RabbitMQUser string `json:"rabbitmq_user,omitempty"`
	RabbitMQPass string `json:"rabbitmq_pass,omitempty"`
	Exchange     string `json:"exchange,omitempty"`
	Queue        string `json:"queue,omitempty"`
	RoutingKey   string `json:"routing_key,omitempty"`
	MessageBody  string `json:"message_body,omitempty"`

	// Custom
	CustomScript string `json:"custom_script,omitempty"`
}

type Endpoint struct {
	Method  string            `json:"method"`
	Path    string            `json:"path"`
	Body    string            `json:"body,omitempty"`
	Headers map[string]string `json:"headers,omitempty"`
	Weight  int               `json:"weight,omitempty"` // For weighted distribution
}

type GRPCMethod struct {
	Name    string `json:"name"`
	Request string `json:"request"` // JSON payload
	Stream  bool   `json:"stream,omitempty"`
	Weight  int    `json:"weight,omitempty"`
}

type TestRun struct {
	ID           string       `json:"id"`
	Config       TestConfig   `json:"config"`
	Status       TestStatus   `json:"status"`
	DashboardURL string       `json:"dashboard_url,omitempty"`
	StartTime    time.Time    `json:"start_time"`
	EndTime      *time.Time   `json:"end_time,omitempty"`
	ScriptPath   string       `json:"script_path"`
	ReportPath   string       `json:"report_path,omitempty"`
	Error        string       `json:"error,omitempty"`
	Metrics      *TestMetrics `json:"metrics,omitempty"`
}

type TestMetrics struct {
	RequestCount    int64   `json:"request_count"`
	FailureCount    int64   `json:"failure_count"`
	AvgResponseTime float64 `json:"avg_response_time"`
	P95ResponseTime float64 `json:"p95_response_time"`
	P99ResponseTime float64 `json:"p99_response_time"`
	RPS             float64 `json:"rps"`
}

type RunTestRequest struct {
	Config TestConfig `json:"config" binding:"required"`
}

type RunTestResponse struct {
	TestID       string `json:"test_id"`
	Status       string `json:"status"`
	DashboardURL string `json:"dashboard_url"`
	Message      string `json:"message"`
}

type TestStatusResponse struct {
	TestID       string       `json:"test_id"`
	Status       TestStatus   `json:"status"`
	DashboardURL string       `json:"dashboard_url,omitempty"`
	StartTime    time.Time    `json:"start_time"`
	EndTime      *time.Time   `json:"end_time,omitempty"`
	Duration     string       `json:"duration,omitempty"`
	Metrics      *TestMetrics `json:"metrics,omitempty"`
	Error        string       `json:"error,omitempty"`
}
