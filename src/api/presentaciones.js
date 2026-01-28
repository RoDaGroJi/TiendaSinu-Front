import api from './axios';

// Obtener medidas disponibles
export const obtenerMedidas = async () => {
  return api.get('/presentaciones/medidas');
};

// Obtener presentaciones de un producto
export const obtenerPresentaciones = async (productId) => {
  return api.get(`/presentaciones/productos/${productId}/presentaciones`);
};

// Obtener una presentación específica
export const obtenerPresentacion = async (presentationId) => {
  return api.get(`/presentaciones/presentaciones/${presentationId}`);
};

// Crear presentación (solo admin)
export const crearPresentacion = async (productId, presentacion) => {
  return api.post(`/presentaciones/productos/${productId}/presentaciones`, presentacion);
};

// Actualizar presentación (solo admin)
export const actualizarPresentacion = async (presentationId, datos) => {
  return api.put(`/presentaciones/presentaciones/${presentationId}`, datos);
};

// Eliminar presentación (solo admin)
export const eliminarPresentacion = async (presentationId) => {
  return api.delete(`/presentaciones/presentaciones/${presentationId}`);
};

export default {
  obtenerMedidas,
  obtenerPresentaciones,
  obtenerPresentacion,
  crearPresentacion,
  actualizarPresentacion,
  eliminarPresentacion
};
