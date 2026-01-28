import React, { useState } from 'react';
import api from '../api/axios';
import { ShoppingCart, X, Package, AlertCircle, Loader } from 'lucide-react';

const CheckoutModal = ({ carrito, total, alCerrar, onPedidoEnviado }) => {
  const [datos, setDatos] = useState({
    nombre: '',
    telefono: '',
    direccion: '',
    observacion: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setDatos({ ...datos, [e.target.name]: e.target.value });
    setError('');
  };

  const validarFormulario = () => {
    if (!datos.nombre.trim()) return 'El nombre es requerido';
    if (!datos.telefono.trim()) return 'El teléfono es requerido';
    if (datos.telefono.length < 7) return 'El teléfono debe tener al menos 7 dígitos';
    if (!datos.direccion.trim()) return 'La dirección es requerida';
    if (carrito.length === 0) return 'El carrito está vacío';
    return '';
  };

  const enviarPedido = async (e) => {
    e.preventDefault();

    const validationError = validarFormulario();
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);

    try {
      const itemsFormateados = carrito.map(p => ({
        product_id: p.product_id,
        presentation_id: p.presentation_id,
        product_name: p.product_name,
        presentation_description: p.presentation_description,
        quantity: p.quantity,
        price_at_time: p.price_at_time
      }));

      await api.post('/ventas/pedido-nuevo', {
        client_name: datos.nombre,
        client_phone: datos.telefono,
        client_address: datos.direccion,
        total_estimated: total,
        observations: datos.observacion || "",
        items: itemsFormateados
      });

      // Éxito
      if (onPedidoEnviado) {
        onPedidoEnviado();
      }

      alCerrar();
    } catch (error) {
      const errorMsg = error.response?.data?.detail || 'Error al procesar el pedido';
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-3xl p-8 w-full max-w-2xl shadow-2xl max-h-[90vh] overflow-y-auto border border-slate-100">

        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-black text-slate-900 flex items-center gap-3">
            <div className="bg-green-100 p-2 rounded-xl">
              <ShoppingCart className="text-green-600" size={24} />
            </div>
            Finalizar Pedido
          </h2>
          <button
            onClick={alCerrar}
            className="p-2 hover:bg-slate-100 rounded-full transition-colors"
            disabled={loading}
          >
            <X size={20} className="text-slate-400" />
          </button>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-4 mb-6 flex items-start gap-3">
            <AlertCircle className="text-red-600 flex-shrink-0 mt-0.5" size={20} />
            <p className="font-bold text-red-900 text-sm">{error}</p>
          </div>
        )}

        {/* Resumen del Pedido */}
        <div className="bg-slate-50 rounded-2xl p-5 mb-6 border border-slate-200">
          <h3 className="font-black text-slate-900 mb-4 flex items-center gap-2">
            <Package size={20} />
            Resumen del Pedido ({carrito.length} línea{carrito.length !== 1 ? 's' : ''})
          </h3>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {carrito.map((item, idx) => (
              <div key={idx} className="flex justify-between items-center bg-white p-3 rounded-xl hover:bg-slate-100 transition-colors">
                <div className="flex-1">
                  <p className="font-bold text-slate-900">{item.product_name}</p>
                  <p className="text-xs text-slate-600 font-medium">{item.presentation_description}</p>
                  <p className="text-xs text-slate-500">
                    {item.quantity} × $
                    {(item.price_at_time ?? 0).toLocaleString()}
                  </p>
                </div>
                <p className="font-black text-green-600">
                  ${(item.price_at_time * item.quantity).toLocaleString()}
                </p>
              </div>
            ))}
          </div>
          <div className="mt-4 pt-4 border-t border-slate-200 flex justify-between items-center">
            <span className="font-black text-slate-900">Total:</span>
            <span className="text-3xl font-black text-green-600">
              ${total.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
          </div>
        </div>

        {/* Formulario */}
        <form onSubmit={enviarPedido} className="space-y-4">
          <div>
            <label className="text-xs font-black text-slate-500 uppercase ml-1 block mb-2">
              Nombre Completo *
            </label>
            <input
              required
              name="nombre"
              placeholder="Ej: Juan Pérez"
              value={datos.nombre}
              onChange={handleChange}
              disabled={loading}
              className="w-full border-2 border-slate-200 p-3 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none transition-all disabled:bg-slate-50 font-medium"
            />
          </div>

          <div>
            <label className="text-xs font-black text-slate-500 uppercase ml-1 block mb-2">
              WhatsApp *
            </label>
            <input
              required
              name="telefono"
              type="tel"
              placeholder="Ej: 3001234567"
              value={datos.telefono}
              onChange={handleChange}
              disabled={loading}
              className="w-full border-2 border-slate-200 p-3 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none transition-all disabled:bg-slate-50 font-medium"
            />
          </div>

          <div>
            <label className="text-xs font-black text-slate-500 uppercase ml-1 block mb-2">
              Dirección de Entrega *
            </label>
            <input
              required
              name="direccion"
              placeholder="Barrio, Calle y Número"
              value={datos.direccion}
              onChange={handleChange}
              disabled={loading}
              className="w-full border-2 border-slate-200 p-3 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none transition-all disabled:bg-slate-50 font-medium"
            />
          </div>

          <div>
            <label className="text-xs font-black text-slate-500 uppercase ml-1 block mb-2">
              Observaciones (Opcional)
            </label>
            <textarea
              name="observacion"
              placeholder="Apto, torre, indicaciones extra..."
              value={datos.observacion}
              onChange={handleChange}
              disabled={loading}
              className="w-full border-2 border-slate-200 p-3 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none transition-all disabled:bg-slate-50 h-20 font-medium resize-none"
            />
          </div>

          {/* Botones */}
          <div className="pt-4 flex gap-3">
            <button
              type="button"
              onClick={alCerrar}
              disabled={loading}
              className="flex-1 bg-slate-100 hover:bg-slate-200 disabled:bg-slate-50 text-slate-700 font-bold py-3 rounded-xl transition-colors disabled:cursor-not-allowed"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-green-600 hover:bg-green-700 disabled:bg-slate-400 text-white font-black py-3 rounded-xl transition-all transform hover:scale-105 active:scale-95 shadow-lg shadow-green-200 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader size={20} className="animate-spin" />
                  Procesando...
                </>
              ) : (
                'Confirmar Pedido'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CheckoutModal;
