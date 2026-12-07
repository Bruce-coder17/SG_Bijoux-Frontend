import axios from "axios";

const baseURL =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api/v1";

const api = axios.create({
  baseURL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Adjunta automáticamente el token JWT en cada petición si hay sesión iniciada
api.interceptors.request.use(
  (config) => {
    const token =
      localStorage.getItem("access_token") || localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Normaliza errores de FastAPI / Axios para mostrar mensajes claros en la UI
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const detail = error?.response?.data?.detail;
    const mensaje = Array.isArray(detail)
      ? detail.map((d) => d.msg).join(" | ")
      : detail || error?.message || "Error en la comunicación con el servidor.";
    return Promise.reject(new Error(mensaje));
  }
);

export default api;