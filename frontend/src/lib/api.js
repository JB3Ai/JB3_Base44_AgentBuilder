import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

const http = axios.create({ baseURL: API, timeout: 120000 });

export const listAgents = () => http.get("/agents").then(r => r.data);
export const getAgent = (id) => http.get(`/agents/${id}`).then(r => r.data);
export const createAgent = (payload) => http.post("/agents", payload).then(r => r.data);
export const updateAgent = (id, payload) => http.put(`/agents/${id}`, payload).then(r => r.data);
export const deleteAgent = (id) => http.delete(`/agents/${id}`).then(r => r.data);
export const generateHeadshot = (id, prompt) =>
  http.post(`/agents/${id}/headshot`, { prompt: prompt || null }).then(r => r.data);
export const councilChat = (question, context, agent_id) =>
  http.post(`/council/chat`, { question, context, agent_id }).then(r => r.data);
export const suggestFields = (name, role, extra) =>
  http.post(`/agents/suggest-fields`, { name, role, extra }).then(r => r.data);
export const listCouncilSessions = (agent_id) =>
  http.get(`/council/sessions`, { params: { agent_id } }).then(r => r.data);

export default http;
