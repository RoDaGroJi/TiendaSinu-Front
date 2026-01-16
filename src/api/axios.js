import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:8000',
});

// Interceptor de solicitudes para añadir el Token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// --- EL CAMBIO ESTÁ AQUÍ ---
// Interceptor de respuestas para manejar el error 401
api.interceptors.response.use(
  (response) => response, // Si la respuesta es OK (200), no hace nada
  (error) => {
    if (error.response && error.response.status === 401) {
      // Si el servidor dice "No autenticado"
      localStorage.removeItem('token'); // Borramos el token por si acaso
      window.location.href = '/'; // Redirección forzosa a la raíz
    }
    return Promise.reject(error);
  }
);

export default api;