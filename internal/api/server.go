package api

import (
	"github.com/gin-gonic/gin"

	"load-test-orchestrator/internal/config"
	"load-test-orchestrator/internal/handlers"
)

type Server struct {
	config  *Config
	router  *gin.Engine
	handler *handlers.TestHandler
}

func NewServer(cfg *config.Config) *Server {
	router := gin.Default()

	// CORS middleware
	router.Use(corsMiddleware(cfg.AllowedOrigins))

	handler := handlers.NewTestHandler(cfg)

	s := &Server{
		config:  &Config{Config: cfg},
		router:  router,
		handler: handler,
	}

	s.setupRoutes()
	return s
}

func (s *Server) setupRoutes() {
	api := s.router.Group("/api/v1")
	{
		// Test execution
		api.POST("/run-test", s.handler.RunTest)
		api.GET("/tests/:id/status", s.handler.GetTestStatus)
		api.DELETE("/tests/:id/stop", s.handler.StopTest)

		// Test management
		api.GET("/tests", s.handler.ListTests)
		api.GET("/tests/:id", s.handler.GetTestDetails)

		// Template management
		api.GET("/templates", s.handler.ListTemplates)

		// Health check
		api.GET("/health", s.handler.HealthCheck)
	}

	// Serve static UI files if available
	s.router.Static("/ui", "./ui/build")
	s.router.GET("/", func(c *gin.Context) {
		c.Redirect(302, "/ui")
	})
}

func (s *Server) Run() error {
	return s.router.Run(s.config.ServerAddress)
}

func corsMiddleware(allowedOrigins []string) gin.HandlerFunc {
	return func(c *gin.Context) {
		origin := c.Request.Header.Get("Origin")

		// Check if origin is allowed
		allowed := false
		for _, o := range allowedOrigins {
			if o == "*" || o == origin {
				allowed = true
				break
			}
		}

		if allowed {
			if origin != "" {
				c.Writer.Header().Set("Access-Control-Allow-Origin", origin)
			} else {
				c.Writer.Header().Set("Access-Control-Allow-Origin", "*")
			}
			c.Writer.Header().Set("Access-Control-Allow-Credentials", "true")
			c.Writer.Header().Set("Access-Control-Allow-Headers", "Content-Type, Content-Length, Accept-Encoding, X-CSRF-Token, Authorization, accept, origin, Cache-Control, X-Requested-With")
			c.Writer.Header().Set("Access-Control-Allow-Methods", "POST, OPTIONS, GET, PUT, DELETE")
		}

		if c.Request.Method == "OPTIONS" {
			c.AbortWithStatus(204)
			return
		}

		c.Next()
	}
}

type Config struct {
	*config.Config
}
