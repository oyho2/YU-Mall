import axios from "axios";

// 백엔드 전용 Axios 인스턴스
const api = axios.create({
  baseURL: "http://localhost:5000",
});

// API 요청 시 JWT 자동 전달
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

export default api;