import React, { useState } from 'react';
import api from '../api/axios';
import { ShoppingCart, X, Package } from 'lucide-react';

const CheckoutModal = ({ carrito, total, alCerrar, onPedidoEnviado }) => {
  const [datos, setDatos] = useState({
    nombre: '',
    telefono: '',
    direccion: '',
    observacion: ''
  });

  const handleChange = (e) => {
    setDatos({ ...datos, [e.target.name]: e.target.value });
  };

  const enviarPedido = async (e) => {
    e.preventDefault();

    try {
      // 1. Mapear el carrito al formato que espera el Backend (SaleItemSchema)
      const itemsFormateados = carrito.map(p => ({
        product_id: p.id,           // Coincide con schema
        product_name: p.name,       // Coincide con schema
        quantity: p.cantidad,       // Coincide con schema
        price_at_time: p.sale_price // Coincide con schema
      }));

      // 2. Guardar registro en el Backend enviando el objeto completo
      await api.post('/ventas/pedido-nuevo', {
        client_name: datos.nombre,
        client_phone: datos.telefono,
        client_address: datos.direccion,
        total_estimated: total,
        observations: datos.observacion || "",
        items: itemsFormateados
      });

      alert("✅ Pedido registrado correctamente. Será gestionado desde el panel.");
      
      // Limpiar el carrito si se proporciona la función
      if (onPedidoEnviado) {
        onPedidoEnviado();
      }
      
      alCerrar();

    } catch (error) {
      console.error("Error al enviar pedido:", error.response?.data || error.message);
      alert("Error al procesar el pedido. Verifica que los datos estén completos.");
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl p-6 w-full max-w-2xl shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <ShoppingCart className="text-green-600" size={24} />
            Finalizar Pedido
          </h2>
          <button onClick={alCerrar} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
            <X size={20} className="text-slate-400" />
          </button>
        </div>

        {/* Resumen del Pedido */}
        <div className="bg-slate-50 rounded-xl p-4 mb-6 border border-slate-200">
          <h3 className="font-bold text-slate-700 mb-3 flex items-center gap-2">
            <Package size={18} />
            Resumen del Pedido
          </h3>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {carrito.length === 0 ? (
              <p className="text-slate-400 text-sm">No hay productos en el carrito</p>
            ) : (
              carrito.map(item => (
                <div key={item.id} className="flex justify-between items-center bg-white p-3 rounded-lg">
                  <div className="flex-1">
                    <p className="font-bold text-slate-800 text-sm">{item.name}</p>
                    <p className="text-xs text-slate-500">
                      {item.cantidad} {item.unit_measure || 'unidad'} × ${item.sale_price.toLocaleString()}
                    </p>
                  </div>
                  <p className="font-black text-green-600">
                    ${(item.sale_price * item.cantidad).toLocaleString()}
                  </p>
                </div>
              ))
            )}
          </div>
          <div className="mt-4 pt-4 border-t border-slate-200 flex justify-between items-center">
            <span className="font-bold text-slate-600">Total:</span>
            <span className="text-2xl font-black text-green-600">
              ${total.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
          </div>
        </div>

        <form onSubmit={enviarPedido} className="space-y-4">
          <div>
            <label className="text-xs font-bold text-slate-500 uppercase ml-1">Nombre Completo</label>
            <input required name="nombre" placeholder="Ej: Juan Pérez" className="w-full border border-slate-200 p-2.5 rounded-xl focus:ring-2 focus:ring-green-500 outline-none" onChange={handleChange} />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-500 uppercase ml-1">WhatsApp</label>
            <input required name="telefono" placeholder="Ej: 3001234567" className="w-full border border-slate-200 p-2.5 rounded-xl focus:ring-2 focus:ring-green-500 outline-none" onChange={handleChange} />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-500 uppercase ml-1">Dirección de Entrega</label>
            <input required name="direccion" placeholder="Barrio, Calle y Número" className="w-full border border-slate-200 p-2.5 rounded-xl focus:ring-2 focus:ring-green-500 outline-none" onChange={handleChange} />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-500 uppercase ml-1">Observaciones (Opcional)</label>
            <textarea name="observacion" placeholder="Apto, torre, indicaciones extra..." className="w-full border border-slate-200 p-2.5 rounded-xl focus:ring-2 focus:ring-green-500 outline-none h-20" onChange={handleChange} />
          </div>

          <div className="pt-4 flex gap-3">
            <button type="button" onClick={alCerrar} className="flex-1 bg-slate-100 text-slate-600 py-3 rounded-xl font-bold hover:bg-slate-200 transition-colors">
              Cancelar
            </button>
            <button type="submit" className="flex-1 bg-green-600 text-white py-3 rounded-xl font-bold hover:bg-green-700 transition-transform active:scale-95 shadow-lg shadow-green-200">
              Confirmar Pedido
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CheckoutModal;