package executor

import (
	"load-test-orchestrator/internal/models"
)

// GetStagesForStrategy returns predefined stages based on test strategy
func GetStagesForStrategy(strategy models.TestStrategy, baseVUs, maxVUs int, duration string) []models.Stage {
	switch strategy {
	case models.TestStrategyLoad:
		// Constant load test
		return []models.Stage{
			{Duration: "30s", Target: baseVUs},  // Ramp up
			{Duration: duration, Target: baseVUs}, // Maintain
			{Duration: "30s", Target: 0},         // Ramp down
		}

	case models.TestStrategyStress:
		// Gradually increase load to find breaking point
		if maxVUs == 0 {
			maxVUs = baseVUs * 5 // Default to 5x base VUs
		}
		increment := maxVUs / 5
		return []models.Stage{
			{Duration: "1m", Target: increment},
			{Duration: "2m", Target: increment * 2},
			{Duration: "2m", Target: increment * 3},
			{Duration: "2m", Target: increment * 4},
			{Duration: "2m", Target: maxVUs},
			{Duration: "2m", Target: maxVUs},
			{Duration: "1m", Target: 0},
		}

	case models.TestStrategySpike:
		// Sudden spikes in traffic
		return []models.Stage{
			{Duration: "30s", Target: baseVUs},
			{Duration: "10s", Target: maxVUs},  // Spike up
			{Duration: "1m", Target: baseVUs},
			{Duration: "10s", Target: maxVUs},  // Spike up again
			{Duration: "1m", Target: baseVUs},
			{Duration: "30s", Target: 0},
		}

	case models.TestStrategySoak:
		// Extended duration at constant load
		return []models.Stage{
			{Duration: "2m", Target: baseVUs},
			{Duration: duration, Target: baseVUs}, // Long duration
			{Duration: "2m", Target: 0},
		}

	default:
		// Default to simple load test
		return []models.Stage{
			{Duration: duration, Target: baseVUs},
		}
	}
}

// GetThresholdsForStrategy returns recommended thresholds based on strategy
func GetThresholdsForStrategy(strategy models.TestStrategy, testType models.TestType) map[string][]string {
	thresholds := make(map[string][]string)

	switch testType {
	case models.TestTypeHTTP:
		switch strategy {
		case models.TestStrategyLoad:
			thresholds["http_req_duration"] = []string{"p(95)<500", "p(99)<1000"}
			thresholds["http_req_failed"] = []string{"rate<0.05"}
		case models.TestStrategyStress:
			// More lenient for stress tests
			thresholds["http_req_duration"] = []string{"p(95)<2000"}
			thresholds["http_req_failed"] = []string{"rate<0.15"}
		case models.TestStrategySpike:
			thresholds["http_req_duration"] = []string{"p(95)<1000"}
			thresholds["http_req_failed"] = []string{"rate<0.10"}
		case models.TestStrategySoak:
			// Strict thresholds for soak tests
			thresholds["http_req_duration"] = []string{"p(95)<500", "p(99)<800"}
			thresholds["http_req_failed"] = []string{"rate<0.02"}
		}

	case models.TestTypeGRPC:
		switch strategy {
		case models.TestStrategyLoad:
			thresholds["grpc_req_duration"] = []string{"p(95)<300", "p(99)<600"}
		case models.TestStrategyStress:
			thresholds["grpc_req_duration"] = []string{"p(95)<1000"}
		}

	case models.TestTypeRabbitMQ:
		switch strategy {
		case models.TestStrategyLoad:
			thresholds["publish_duration"] = []string{"p(95)<100"}
			thresholds["publish_success"] = []string{"rate>0.95"}
		case models.TestStrategyStress:
			thresholds["publish_success"] = []string{"rate>0.90"}
		}
	}

	return thresholds
}

