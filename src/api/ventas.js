import api from './axios';

/**
 * Servicio centralizado para operaciones de ventas
 * Optimiza las llamadas a la API y centraliza la lógica
 */

export const ventasService = {
  // Crear un nuevo pedido
  crearPedido: async (pedidoData) => {
    const response = await api.post('/ventas/pedido-nuevo', pedidoData);
    return response.data;
  },

  // Obtener historial de ventas (con filtro de fecha opcional)
  obtenerHistorial: async (fecha = null) => {
    const url = fecha 
      ? `/ventas/historial?fecha=${fecha}`
      : '/ventas/historial';
    const response = await api.get(url);
    return response.data;
  },

  // Obtener solo ventas del día actual
  obtenerVentasHoy: async () => {
    const response = await api.get('/ventas/ventas-hoy');
    return response.data;
  },

  // Obtener pedidos pendientes
  obtenerPedidosPendientes: async () => {
    const response = await api.get('/ventas/pedidos-pendientes');
    return response.data;
  },

  // Despachar un pedido
  despacharPedido: async (pedidoId, productosADescontar, desdeModuloVenta = false) => {
    const url = desdeModuloVenta
      ? `/ventas/despachar/${pedidoId}?desde_modulo_venta=true`
      : `/ventas/despachar/${pedidoId}`;
    const response = await api.post(url, productosADescontar);
    return response.data;
  },

  // Actualizar un pedido
  actualizarPedido: async (pedidoId, pedidoData) => {
    const response = await api.put(`/ventas/actualizar/${pedidoId}`, pedidoData);
    return response.data;
  }
};
