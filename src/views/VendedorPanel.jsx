import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import { ShoppingCart, CheckCircle, Search, Trash2, Plus, Minus, Clock, Package, LogOut, User, Bell, X, Edit3, Eye, LayoutDashboard, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const VendedorPanel = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('punto-venta');
  const [productos, setProductos] = useState([]);
  const [carrito, setCarrito] = useState([]);
  const [filtro, setFiltro] = useState('');
  const [filtroCategoria, setFiltroCategoria] = useState('');
  const [cliente, setCliente] = useState({ name: '', phone: '000', address: 'Local' });
  const [historial, setHistorial] = useState([]);
  const [pedidosPendientes, setPedidosPendientes] = useState([]);
  const [modalVenta, setModalVenta] = useState(null);
  const [itemsGestion, setItemsGestion] = useState([]);
  const [categorias, setCategorias] = useState([]);
  
  // Estados para estadísticas del vendedor
  const [estadisticasHoy, setEstadisticasHoy] = useState(null);

  useEffect(() => {
    cargarProductos();
    cargarHistorial();
    cargarPedidosPendientes();
    // Polling cada 30 segundos para verificar nuevos pedidos
    const interval = setInterval(() => {
      cargarPedidosPendientes();
      cargarHistorial();
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/');
  };

  const cargarHistorial = async () => {
    try {
      const res = await api.get('/ventas/ventas-hoy');
      setHistorial(res.data);
      
      // Calcular estadísticas
      const totalPedidos = res.data.length;
      const totalVendido = res.data.reduce((sum, venta) => sum + venta.total_estimated, 0);
      setEstadisticasHoy({
        totalPedidos,
        totalVendido,
        promedio: totalPedidos > 0 ? totalVendido / totalPedidos : 0
      });
    } catch (err) { console.error("Error al cargar historial"); }
  };

  const cargarPedidosPendientes = async () => {
    try {
      const res = await api.get('/ventas/pedidos-pendientes');
      setPedidosPendientes(res.data);
    } catch (err) { console.error("Error al cargar pedidos pendientes"); }
  };

  const cargarProductos = async () => {
    try {
      const res = await api.get('/productos/admin/all');
      const productosActivos = res.data.filter(p => p.status);
      setProductos(productosActivos);
      
      // Extraer categorías únicas de los productos
      const catsUnicas = [...new Set(productosActivos.map(p => p.category).filter(Boolean))];
      setCategorias(catsUnicas);
    } catch (err) { console.error("Error al cargar productos"); }
  };

  const agregarAlCarrito = (producto) => {
    const existe = carrito.find(item => item.id === producto.id);
    if (existe) { 
      actualizarCantidad(producto.id, 1); 
    } else { 
      setCarrito([...carrito, { ...producto, cantidad: 1 }]); 
    }
  };

  const actualizarCantidad = (id, delta) => {
    setCarrito(prev => prev.map(item => {
      if (item.id === id) {
        const nuevaCant = parseFloat((item.cantidad + delta).toFixed(2));
        return nuevaCant > 0 ? { ...item, cantidad: nuevaCant } : item;
      }
      return item;
    }));
  };

  const manejarCambioManual = (id, valor) => {
    const num = parseFloat(valor);
    setCarrito(prev => prev.map(item => {
      if (item.id === id) {
        return !isNaN(num) && num > 0 ? { ...item, cantidad: num } : item;
      }
      return item;
    }));
  };

  const eliminarDelCarrito = (id) => {
    setCarrito(prev => prev.filter(item => item.id !== id));
  };

  const registrarVenta = async () => {
    if (carrito.length === 0) return alert("El carrito está vacío");
    try {
      const totalVenta = carrito.reduce((acc, item) => acc + (item.sale_price * item.cantidad), 0);
      const resPedido = await api.post('/ventas/pedido-nuevo', {
        client_name: cliente.name || "Cliente General",
        client_phone: cliente.phone,
        client_address: cliente.address,
        total_estimated: totalVenta,
        observations: "Venta directa desde módulo de venta",
        items: carrito.map(item => ({
          product_id: item.id,
          product_name: item.name,
          quantity: item.cantidad,
          price_at_time: item.sale_price
        }))
      });
      const productosADescontar = carrito.map(item => ({
        product_id: item.id,
        quantity: item.cantidad,
        type: 'egreso',
        observation: `Despacho Pedido #${resPedido.data.id}`
      }));
      // Indicar que viene del módulo de venta para que vaya directo a completado
      await api.post(`/ventas/despachar/${resPedido.data.id}?desde_modulo_venta=true`, productosADescontar);
      alert("✅ Venta procesada y completada");
      setCarrito([]);
      setCliente({ name: '', phone: '000', address: 'Local' });
      cargarProductos();
      cargarHistorial();
      cargarPedidosPendientes();
    } catch (err) { 
      console.error(err);
      alert("Error al procesar: " + (err.response?.data?.detail || err.message));
    }
  };

  const abrirDetalleVenta = (venta) => {
    // Limpiar campos del módulo de ventas cuando se gestiona un pedido
    setCarrito([]);
    setCliente({ name: '', phone: '000', address: 'Local' });
    setFiltro('');
    setFiltroCategoria('');
    
    setModalVenta(venta);
    const productosPedido = (venta && venta.items) ? venta.items : [];
    setItemsGestion(productosPedido.map(item => ({
      ...item,
      quantity: item.quantity || 0,
      product_id: item.product_id || item.id
    })));
  };

  const actualizarCantReal = (productId, valor) => {
    const numValue = valor === "" ? 0 : parseFloat(valor);
    setItemsGestion(prev =>
      prev.map(item =>
        item.product_id === productId
          ? { ...item, quantity: numValue }
          : item
      )
    );
  };

  const actualizarPrecio = (productId, valor) => {
    const numValue = valor === "" ? 0 : parseFloat(valor);
    setItemsGestion(prev =>
      prev.map(item =>
        item.product_id === productId
          ? { ...item, price_at_time: numValue }
          : item
      )
    );
  };

  const completarYDescontarStock = async () => {
    try {
      // Calcular nuevo total
      const nuevoTotal = itemsGestion.reduce((acc, item) => acc + (item.price_at_time * item.quantity), 0);
      
      // Actualizar el pedido primero
      await api.put(`/ventas/actualizar/${modalVenta.id}`, {
        client_name: modalVenta.client_name,
        client_phone: modalVenta.client_phone,
        client_address: modalVenta.client_address,
        total_estimated: nuevoTotal,
        observations: modalVenta.observations || "",
        items: itemsGestion.map(item => ({
          product_id: item.product_id,
          product_name: item.product_name,
          quantity: item.quantity,
          price_at_time: item.price_at_time
        }))
      });

      // Descontar del stock
      const productosADescontar = itemsGestion.map(item => ({
        product_id: item.product_id,
        quantity: item.quantity,
        type: 'egreso',
        observation: `Despacho Pedido #${modalVenta.id}`
      }));

      await api.post(`/ventas/despachar/${modalVenta.id}`, productosADescontar);

      alert("✅ Pedido actualizado, despachado e inventario actualizado");
      setModalVenta(null);
      cargarHistorial();
      cargarPedidosPendientes();
    } catch (err) {
      console.error(err);
      alert("❌ Error al procesar el despacho. Revisa el stock disponible.");
    }
  };

  const productosFiltrados = productos.filter(p => {
    const coincideNombre = p.name.toLowerCase().includes(filtro.toLowerCase());
    const coincideCategoria = !filtroCategoria || p.category === filtroCategoria;
    return coincideNombre && coincideCategoria;
  });

  return (
    <div className="min-h-screen bg-[#F4F7FE] text-slate-800 font-sans">
      {/* MODAL DE GESTIÓN DE PEDIDO */}
      {modalVenta && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-3xl rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in duration-300">
            <div className="p-6 border-b flex justify-between items-center bg-slate-50">
              <div>
                <h2 className="text-xl font-black text-slate-900">Pedido #{modalVenta.id}</h2>
                <p className="text-sm text-slate-500 font-bold">{modalVenta.client_name}</p>
              </div>
              <button onClick={() => setModalVenta(null)} className="p-2 hover:bg-slate-200 rounded-full transition-colors"><X size={20} /></button>
            </div>

            <div className="p-6 max-h-[50vh] overflow-y-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="text-[10px] font-black uppercase text-slate-400">
                    <th className="pb-3">Producto</th>
                    <th className="pb-3 text-center">Cantidad</th>
                    <th className="pb-3 text-right">Precio Unit.</th>
                    <th className="pb-3 text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {itemsGestion.map((item, index) => (
                    <tr key={item.product_id || index}>
                      <td className="py-3 font-bold text-slate-700">{item.product_name}</td>
                      <td className="py-3 text-center">
                        <input
                          type="number"
                          step="0.1"
                          className="w-20 p-2 bg-blue-50 border-none rounded-xl text-center font-black text-blue-600 outline-none focus:ring-2 focus:ring-blue-500"
                          value={item.quantity}
                          onChange={(e) => actualizarCantReal(item.product_id, e.target.value)}
                        />
                      </td>
                      <td className="py-3 text-right">
                        <input
                          type="number"
                          step="0.01"
                          className="w-24 p-2 bg-green-50 border-none rounded-xl text-right font-black text-green-600 outline-none focus:ring-2 focus:ring-green-500"
                          value={item.price_at_time}
                          onChange={(e) => actualizarPrecio(item.product_id, e.target.value)}
                        />
                      </td>
                      <td className="py-3 text-right font-black text-slate-900">
                        ${(item.quantity * item.price_at_time).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="p-6 bg-slate-50 border-t flex justify-between items-center">
              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase">Total</p>
                <p className="text-xl font-black text-slate-900">
                  ${itemsGestion.reduce((acc, item) => acc + (item.price_at_time * item.quantity), 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </p>
              </div>
              {modalVenta.status ? (
                <button onClick={completarYDescontarStock} className="bg-blue-600 text-white px-6 py-3 rounded-2xl font-black shadow-lg hover:bg-blue-700 flex items-center gap-2 transition-all">
                  <CheckCircle size={18} /> Confirmar Despacho
                </button>
              ) : (
                <span className="bg-emerald-100 text-emerald-600 px-4 py-2 rounded-xl font-bold flex items-center gap-2">
                  <CheckCircle size={18} /> Venta Completada
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* HEADER PREMIUM */}
      <header className="bg-white/80 backdrop-blur-md border-b border-slate-200 p-4 flex justify-between items-center sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="bg-blue-600 p-2 rounded-xl shadow-lg shadow-blue-200">
            <Package className="text-white" size={20} />
          </div>
          <span className="font-bold text-xl tracking-tight text-slate-800">ADMIN<span className="text-blue-600">PRO</span></span>
        </div>

        <div className="hidden md:flex bg-slate-100 p-1 rounded-2xl border border-slate-200">
          <button onClick={() => setActiveTab('punto-venta')} className={`px-6 py-2 rounded-xl font-bold flex items-center gap-2 transition-all ${activeTab === 'punto-venta' ? 'bg-white shadow-sm text-blue-600' : 'text-slate-500'}`}>
            <ShoppingCart size={18} /> Ventas
          </button>
          <button onClick={() => setActiveTab('estadisticas')} className={`px-6 py-2 rounded-xl font-bold flex items-center gap-2 transition-all ${activeTab === 'estadisticas' ? 'bg-white shadow-sm text-blue-600' : 'text-slate-500'}`}>
            <LayoutDashboard size={18} /> Hoy
          </button>
        </div>

        <div className="flex items-center gap-3">
          {pedidosPendientes.length > 0 && (
            <div className="relative">
              <div className="bg-red-500 text-white px-3 py-2 rounded-xl font-bold flex items-center gap-2 animate-pulse">
                <Bell size={18} />
                <span>{pedidosPendientes.length} Pendiente{pedidosPendientes.length > 1 ? 's' : ''}</span>
              </div>
            </div>
          )}
          <button onClick={handleLogout} className="group bg-red-50 text-red-500 px-4 py-2 rounded-xl font-bold flex items-center gap-2 hover:bg-red-500 hover:text-white transition-all duration-300">
            <LogOut size={18} className="group-hover:-translate-x-1 transition-transform" /> Salir
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6 space-y-8">
        {activeTab === 'punto-venta' ? (
          <>
            <div>
              <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight">Punto de Venta</h1>
              <p className="text-slate-500 font-medium">Gestiona tus pedidos de forma ágil</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* IZQUIERDA: CATÁLOGO (Col 8) */}
          <div className="lg:col-span-8 space-y-6">
            <div className="flex gap-4">
              <div className="relative group flex-1">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors" />
                <input
                  type="text"
                  placeholder="Buscar producto por nombre..."
                  className="w-full pl-12 pr-4 py-4 bg-white rounded-2xl shadow-sm border border-slate-200 outline-none focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all text-lg font-medium"
                  value={filtro}
                  onChange={(e) => setFiltro(e.target.value)}
                />
              </div>
              <select
                value={filtroCategoria}
                onChange={(e) => setFiltroCategoria(e.target.value)}
                className="px-4 py-4 bg-white rounded-2xl shadow-sm border border-slate-200 outline-none text-lg font-medium cursor-pointer focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all"
              >
                <option value="">Todas las categorías</option>
                {categorias.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {productosFiltrados.map(p => (
                <div
                  key={p.id}
                  onClick={() => p.stock?.current_quantity > 0 && agregarAlCarrito(p)}
                  className={`group relative p-5 rounded-[2rem] bg-white border border-slate-100 shadow-sm transition-all cursor-pointer overflow-hidden ${
                    p.stock?.current_quantity <= 0 ? 'opacity-50 grayscale cursor-not-allowed' : 'hover:shadow-xl hover:-translate-y-1 active:scale-95'
                  }`}
                >
                  <div className="relative z-10">
                    <div className="flex justify-between items-start mb-1">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Existencia: {p.stock?.current_quantity || 0}</span>
                      <span className="text-[10px] font-bold text-blue-400 uppercase bg-blue-50 px-2 py-1 rounded-lg">{p.category}</span>
                    </div>
                    <h3 className="text-lg font-bold text-slate-800 mt-1 truncate">{p.name}</h3>
                    <p className="text-2xl font-black text-blue-600 mt-2">${p.sale_price.toLocaleString()}</p>
                  </div>
                  <div className="absolute top-0 right-0 p-4 opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="bg-blue-600 text-white p-2 rounded-xl shadow-lg shadow-blue-200">
                      <Plus size={20} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* DERECHA: CARRITO (Col 4) */}
          <div className="lg:col-span-4">
            <div className="bg-white p-6 rounded-[2.5rem] shadow-xl shadow-slate-200/50 border border-slate-100 sticky top-28">
              <div className="flex items-center gap-3 mb-6">
                <div className="bg-blue-50 p-2 rounded-lg"><ShoppingCart className="text-blue-600" size={20} /></div>
                <h2 className="text-xl font-bold text-slate-800">Detalle de Venta</h2>
              </div>

              {/* INPUT CLIENTE MÁS FINO */}
              <div className="space-y-4 mb-6">
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <input
                    type="text"
                    placeholder="Nombre del Cliente"
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 rounded-xl border-none outline-none focus:ring-2 focus:ring-blue-500 transition-all font-semibold text-slate-700"
                    value={cliente.name}
                    onChange={e => setCliente({ ...cliente, name: e.target.value })}
                  />
                </div>
              </div>

              {/* LISTA DE ITEMS */}
              <div className="space-y-3 max-h-[30vh] overflow-y-auto pr-2 custom-scrollbar mb-6">
                {carrito.map(item => (
                  <div key={item.id} className="p-3 bg-slate-50 rounded-2xl border border-slate-100 group">
                    <div className="flex justify-between items-start mb-2">
                      <span className="font-bold text-sm text-slate-700 truncate w-32">{item.name}</span>
                      <button onClick={() => eliminarDelCarrito(item.id)} className="text-slate-300 hover:text-red-500 transition-colors">
                        <Trash2 size={16} />
                      </button>
                    </div>
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2 bg-white rounded-lg p-1 border border-slate-200">
                        <button onClick={() => actualizarCantidad(item.id, -0.1)} className="p-1 text-slate-400 hover:bg-slate-50 rounded-md"><Minus size={12}/></button>
                        <input type="number" step="0.01" className="w-10 text-center font-bold text-blue-600 text-xs bg-transparent outline-none" value={item.cantidad} onChange={(e) => manejarCambioManual(item.id, e.target.value)} />
                        <button onClick={() => actualizarCantidad(item.id, 0.1)} className="p-1 text-slate-400 hover:bg-slate-50 rounded-md"><Plus size={12}/></button>
                      </div>
                      <span className="font-bold text-slate-800 text-sm">${(item.sale_price * item.cantidad).toLocaleString()}</span>
                    </div>
                  </div>
                ))}
                {carrito.length === 0 && (
                  <div className="py-10 text-center text-slate-300 font-medium border-2 border-dashed border-slate-100 rounded-2xl">
                    Carrito vacío
                  </div>
                )}
              </div>

              {/* TOTAL Y BOTÓN REDUCIDO */}
              <div className="pt-4 border-t border-slate-100">
                <div className="flex justify-between items-center mb-4 px-2">
                  <span className="text-slate-400 font-bold text-xs uppercase tracking-widest">Total</span>
                  <span className="text-2xl font-black text-slate-900">
                    ${carrito.reduce((acc, item) => acc + (item.sale_price * item.cantidad), 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <button
                  onClick={registrarVenta}
                  disabled={carrito.length === 0}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white py-4 rounded-2xl font-bold text-sm transition-all shadow-lg shadow-blue-200 flex items-center justify-center gap-2 disabled:bg-slate-200 disabled:shadow-none"
                >
                  <CheckCircle size={18} /> Confirmar Despacho
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* PEDIDOS PENDIENTES */}
        {pedidosPendientes.length > 0 && (
          <div className="bg-amber-50 border-2 border-amber-200 p-8 rounded-[2.5rem] shadow-sm">
            <div className="flex items-center gap-3 mb-6">
              <Bell className="text-amber-600" size={24} />
              <h2 className="text-2xl font-bold text-amber-900">Pedidos Pendientes</h2>
            </div>
            <div className="grid gap-3">
              {pedidosPendientes.map(venta => (
                <div key={venta.id} className="flex items-center justify-between p-4 bg-white rounded-2xl border border-amber-200 hover:border-amber-300 transition-all group">
                  <div className="flex items-center gap-4">
                    <div className="bg-amber-100 p-3 rounded-xl font-bold text-amber-600 shadow-sm text-sm">
                      {new Date(venta.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                    <div>
                      <p className="font-bold text-slate-700">{venta.client_name}</p>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tighter">Pedido #{venta.id}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-6">
                    <span className="font-black text-slate-900">${venta.total_estimated.toLocaleString()}</span>
                    <button onClick={() => abrirDetalleVenta(venta)} className="p-3 rounded-xl transition-all shadow-md flex items-center gap-2 font-bold bg-blue-600 text-white hover:bg-blue-700">
                      <Edit3 size={18} /> Gestionar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* HISTORIAL MÁS LIMPIO */}
        <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-100">
          <div className="flex items-center gap-3 mb-8">
            <Clock className="text-blue-500" size={24} />
            <h2 className="text-2xl font-bold text-slate-800">Ventas de hoy</h2>
          </div>
          <div className="grid gap-3">
            {historial.length === 0 ? (
              <div className="text-center py-10 text-slate-400 font-medium">
                No hay ventas registradas hoy
              </div>
            ) : (
              historial.map(venta => (
                <div key={venta.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-white hover:border-slate-200 transition-all group">
                  <div className="flex items-center gap-4">
                    <div className="bg-white p-3 rounded-xl font-bold text-blue-600 shadow-sm text-sm">
                      {new Date(venta.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                    <div>
                      <p className="font-bold text-slate-700">{venta.client_name}</p>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tighter">Pedido #{venta.id}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-6">
                    <span className="font-black text-slate-900">${venta.total_estimated.toLocaleString()}</span>
                    <span className={`px-4 py-1.5 rounded-xl text-[10px] font-bold uppercase ${venta.status ? 'bg-amber-100 text-amber-600' : 'bg-emerald-100 text-emerald-600'}`}>
                      {venta.status ? 'Pendiente' : 'Completado'}
                    </span>
                    <button onClick={() => abrirDetalleVenta(venta)} className={`p-3 rounded-xl transition-all shadow-md flex items-center gap-2 font-bold ${venta.status ? 'bg-blue-600 text-white hover:bg-blue-700' : 'bg-white text-slate-400 hover:text-blue-600'}`}>
                      {venta.status ? <Edit3 size={18} /> : <Eye size={18} />}
                      {venta.status ? 'Gestionar' : 'Ver'}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
          </>
        ) : activeTab === 'estadisticas' ? (
          /* ESTADÍSTICAS DEL VENDEDOR */
          <div className="space-y-6 animate-in fade-in duration-500">
            <div>
              <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight">Tu Desempeño Hoy</h1>
              <p className="text-slate-500 font-medium">Resumen de tus ventas del día</p>
            </div>

            {estadisticasHoy && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-8 rounded-2xl border border-blue-200 shadow-sm">
                  <p className="text-sm font-bold text-blue-600 uppercase tracking-wide">Pedidos Realizados</p>
                  <p className="text-5xl font-black text-blue-900 mt-3">{estadisticasHoy.totalPedidos}</p>
                  <p className="text-sm text-blue-700 mt-2 font-medium">transacciones completadas</p>
                </div>
                <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 p-8 rounded-2xl border border-emerald-200 shadow-sm">
                  <p className="text-sm font-bold text-emerald-600 uppercase tracking-wide">Total Vendido</p>
                  <p className="text-5xl font-black text-emerald-900 mt-3">${estadisticasHoy.totalVendido?.toFixed(2) || '0.00'}</p>
                  <p className="text-sm text-emerald-700 mt-2 font-medium">monto acumulado</p>
                </div>
                <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-8 rounded-2xl border border-purple-200 shadow-sm">
                  <p className="text-sm font-bold text-purple-600 uppercase tracking-wide">Promedio por Pedido</p>
                  <p className="text-5xl font-black text-purple-900 mt-3">${estadisticasHoy.promedio?.toFixed(2) || '0.00'}</p>
                  <p className="text-sm text-purple-700 mt-2 font-medium">valor promedio</p>
                </div>
              </div>
            )}

            <section className="bg-white p-8 rounded-[2rem] shadow-sm border border-slate-100">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-black flex items-center gap-2 text-slate-800"><Clock className="text-blue-600" /> Historial de Ventas Hoy</h2>
                <button 
                  onClick={cargarHistorial}
                  className="bg-blue-600 text-white px-6 py-2 rounded-lg font-bold hover:bg-blue-700 transition-all flex items-center gap-2"
                >
                  <RefreshCw size={18} /> Actualizar
                </button>
              </div>

              {historial.length === 0 ? (
                <div className="text-center py-12 text-slate-400">
                  <Clock size={32} className="mx-auto mb-4 opacity-50" />
                  Sin ventas registradas hoy
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b-2 border-slate-200">
                        <th className="text-left py-3 px-4 font-black text-slate-600">Hora</th>
                        <th className="text-left py-3 px-4 font-black text-slate-600">Cliente</th>
                        <th className="text-left py-3 px-4 font-black text-slate-600">Pedido</th>
                        <th className="text-right py-3 px-4 font-black text-slate-600">Monto</th>
                        <th className="text-left py-3 px-4 font-black text-slate-600">Estado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {historial.map((venta) => (
                        <tr key={venta.id} className="border-b border-slate-100 hover:bg-slate-50">
                          <td className="py-3 px-4 font-medium text-slate-900">
                            {new Date(venta.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </td>
                          <td className="py-3 px-4 font-medium text-slate-900">{venta.client_name}</td>
                          <td className="py-3 px-4 text-blue-600 font-bold">#{venta.id}</td>
                          <td className="py-3 px-4 text-right font-bold text-emerald-600">${venta.total_estimated?.toFixed(2)}</td>
                          <td className="py-3 px-4">
                            <span className={`px-3 py-1 rounded-full text-xs font-bold ${venta.status ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>
                              {venta.status ? '⏳ Pendiente' : '✓ Completado'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        ) : null}
      </main>
    </div>
  );
};

export default VendedorPanel;