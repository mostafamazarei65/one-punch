import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import './App.css';
import TestRunner from './components/TestRunner';
import TestHistory from './components/TestHistory';
import TestDetails from './components/TestDetails';
import Dashboard from './components/Dashboard';

function App() {
  const [activeTab, setActiveTab] = useState('runner');

  return (
    <Router>
      <div className="App">
        <header className="app-header">
          <div className="container">
            <h1>👊 one punch</h1>
            <p className="subtitle">HTTP • gRPC • RabbitMQ • Custom Async</p>
          </div>
        </header>

        <nav className="app-nav">
          <div className="container">
            <Link 
              to="/" 
              className={`nav-link ${activeTab === 'runner' ? 'active' : ''}`}
              onClick={() => setActiveTab('runner')}
            >
              Test Runner
            </Link>
            <Link 
              to="/history" 
              className={`nav-link ${activeTab === 'history' ? 'active' : ''}`}
              onClick={() => setActiveTab('history')}
            >
              Test History
            </Link>
            <Link 
              to="/dashboard" 
              className={`nav-link ${activeTab === 'dashboard' ? 'active' : ''}`}
              onClick={() => setActiveTab('dashboard')}
            >
              Live Dashboard
            </Link>
          </div>
        </nav>

        <main className="app-main">
          <div className="container">
            <Routes>
              <Route path="/" element={<TestRunner />} />
              <Route path="/history" element={<TestHistory />} />
              <Route path="/test/:id" element={<TestDetails />} />
              <Route path="/dashboard" element={<Dashboard />} />
            </Routes>
          </div>
        </main>

        <footer className="app-footer">
          <div className="container">
            <p>one punch v1.0 | Powered by k6 & Go</p>
          </div>
        </footer>
      </div>
    </Router>
  );
}

export default App;

