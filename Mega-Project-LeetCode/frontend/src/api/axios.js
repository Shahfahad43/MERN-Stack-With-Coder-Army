import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:3000",
  headers: { "Content-Type": "application/json" },
  withCredentials: true, // 🔴 REQUIRED — sends the httpOnly cookie
});

export default api;
