import axios from 'axios';

const API = axios.create({
  baseURL: 'http://localhost:8000/api',
  timeout: 120000,
  headers: { 'Content-Type': 'application/json' },
});

export async function analyzeRepo(request) {
  const { data } = await API.post('/analyze', request);
  return data;
}

export async function getAnalysis(analysisId) {
  const { data } = await API.get(`/analysis/${analysisId}`);
  return data;
}

export async function healthCheck() {
  const { data } = await API.get('/health');
  return data;
}

export default API;
