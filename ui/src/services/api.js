import axios from 'axios';

// Use relative URL so it works with nginx proxy
const API_BASE_URL = process.env.REACT_APP_API_URL || '/api/v1';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const runTest = async (testConfig) => {
  const response = await api.post('/run-test', { config: testConfig });
  return response.data;
};

export const getTestStatus = async (testId) => {
  const response = await api.get(`/tests/${testId}/status`);
  return response.data;
};

export const stopTest = async (testId) => {
  const response = await api.delete(`/tests/${testId}/stop`);
  return response.data;
};

export const listTests = async () => {
  const response = await api.get('/tests');
  return response.data;
};

export const getTestDetails = async (testId) => {
  const response = await api.get(`/tests/${testId}`);
  return response.data;
};

export const listTemplates = async () => {
  const response = await api.get('/templates');
  return response.data;
};

export const checkHealth = async () => {
  const response = await api.get('/health');
  return response.data;
};

export default api;
