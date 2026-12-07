import api from "./api";

export async function registrarCliente(payload) {
  const response = await api.post("/auth/register", payload);
  return response.data;
}

export async function iniciarSesion(credentials) {
  const response = await api.post("/auth/login", credentials);
  const data = response.data;
  if (data?.access_token) {
    localStorage.setItem("access_token", data.access_token);
  }
  return data;
}

export async function cerrarSesion() {
  try {
    await api.post("/auth/logout");
  } finally {
    localStorage.removeItem("access_token");
  }
}

export async function recuperarPassword(payload) {
  const response = await api.post("/auth/password-recovery", payload);
  return response.data;
}