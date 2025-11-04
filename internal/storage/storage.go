package storage

import (
	"sync"

	"load-test-orchestrator/internal/models"
)

// TestStorage provides in-memory storage for test runs
// In production, this should be replaced with a proper database
type TestStorage struct {
	mu    sync.RWMutex
	tests map[string]*models.TestRun
}

func NewTestStorage() *TestStorage {
	return &TestStorage{
		tests: make(map[string]*models.TestRun),
	}
}

func (s *TestStorage) Store(test *models.TestRun) {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.tests[test.ID] = test
}

func (s *TestStorage) Get(id string) (*models.TestRun, bool) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	test, exists := s.tests[id]
	return test, exists
}

func (s *TestStorage) List() []*models.TestRun {
	s.mu.RLock()
	defer s.mu.RUnlock()
	
	tests := make([]*models.TestRun, 0, len(s.tests))
	for _, test := range s.tests {
		tests = append(tests, test)
	}
	return tests
}

func (s *TestStorage) Delete(id string) {
	s.mu.Lock()
	defer s.mu.Unlock()
	delete(s.tests, id)
}

