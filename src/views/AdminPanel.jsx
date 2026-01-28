import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import {
    PlusCircle, Package, Trash2, RefreshCw, LogOut,
    LayoutDashboard, ShoppingCart, Plus, AlignLeft,
    Search, User, CheckCircle, Minus, Clock, Eye, X, Edit3, Bell, Calendar
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const AdminPanel = () => {
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState('inventario');
    const [productos, setProductos] = useState([]);
    const [loading, setLoading] = useState(false);

    // Estados para la lógica de Ventas
    const [carrito, setCarrito] = useState([]);
    const [filtro, setFiltro] = useState('');
    const [filtroCategoria, setFiltroCategoria] = useState('');
    const [cliente, setCliente] = useState({ name: '', phone: '000', address: 'Local' });
    const [historial, setHistorial] = useState([]);
    const [filtroFecha, setFiltroFecha] = useState('');
    const [pedidosPendientes, setPedidosPendientes] = useState([]);
    const [categorias, setCategorias] = useState([]);
    const [medidas, setMedidas] = useState([]);

    // --- ESTADOS PARA GESTIÓN DE VENTA ---
    const [modalVenta, setModalVenta] = useState(null);
    const [itemsGestion, setItemsGestion] = useState([]);

    // Estado para el formulario de inventario
    const [nuevoProd, setNuevoProd] = useState({
        name: '', description: '', unit_measure: '',
        purchase_price: '', sale_price: '', category: ''
    });

    // Estado para crear usuario
    const [nuevoUsuario, setNuevoUsuario] = useState({
        username: '', password: '', role: 'vendedor'
    });
    const [usuarios, setUsuarios] = useState([]);

    // Estados para estadísticas
    const [estadisticas, setEstadisticas] = useState(null);
    const [estadisticasProductos, setEstadisticasProductos] = useState([]);
    const [periodoEstadistica, setPeriodoEstadistica] = useState('hoy');

    // Estado para editar producto
    const [editandoProducto, setEditandoProducto] = useState(null);

    const cargarDatos = async () => {
        setLoading(true);
        try {
            const [resProds, resHist, resPendientes] = await Promise.all([
                api.get('/productos/admin/all'),
                filtroFecha 
                    ? api.get(`/ventas/historial?fecha=${filtroFecha}`)
                    : api.get('/ventas/historial'),
                api.get('/ventas/pedidos-pendientes')
            ]);
            setProductos(resProds.data);
            setHistorial(resHist.data);
            setPedidosPendientes(resPendientes.data);
            
            // Extraer categorías únicas de los productos
            const catsUnicas = [...new Set(resProds.data.map(p => p.category).filter(Boolean))];
            setCategorias(catsUnicas);
        } catch (err) {
            console.error("Error cargando datos:", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { 
        cargarDatos();
        cargarMedidas();
    }, [filtroFecha]);

    const cargarMedidas = async () => {
        try {
            const res = await api.get('/presentaciones/medidas');
            setMedidas(res.data);
        } catch (err) {
            console.error("Error cargando medidas:", err);
        }
    };

    // Polling cada 30 segundos para verificar nuevos pedidos
    useEffect(() => {
        const interval = setInterval(() => {
            cargarDatos();
        }, 30000);
        return () => clearInterval(interval);
    }, [filtroFecha]);

    // Cargar usuarios cuando se abre la pestaña
    useEffect(() => {
        if (activeTab === 'usuarios') {
            cargarUsuarios();
        } else if (activeTab === 'estadisticas') {
            cargarEstadisticas();
        }
    }, [activeTab, periodoEstadistica]);

    // --- LÓGICA DE GESTIÓN DE PEDIDOS ---
    const abrirDetalleVenta = (venta) => {
        // Limpiar campos del módulo de ventas cuando se gestiona un pedido
        setCarrito([]);
        setCliente({ name: '', phone: '000', address: 'Local' });
        setFiltro('');
        setFiltroCategoria('');
        
        setModalVenta(venta);
        const productosPedido = (venta && venta.items) ? venta.items : [];

        // Inicializamos itemsGestion asegurando que quantity sea el valor que se puede editar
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
            
            // Actualizar el pedido primero con los nuevos valores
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
            cargarDatos();
        } catch (err) {
            console.error(err);
            alert("❌ Error al procesar el despacho. Revisa el stock disponible.");
        }
    };

    // --- LÓGICA DE INVENTARIO ---
    const guardarProducto = async (e) => {
        e.preventDefault();
        try {
            await api.post('/productos/', nuevoProd);
            setNuevoProd({ name: '', description: '', unit_measure: '', purchase_price: '', sale_price: '', category: '' });
            cargarDatos();
            alert("✅ Producto guardado correctamente");
        } catch (error) { alert("❌ Error al guardar producto"); }
    };

    const abrirEditarProducto = (producto) => {
        setEditandoProducto({ ...producto });
    };

    const guardarEdicionProducto = async (e) => {
        e.preventDefault();
        if (!editandoProducto.id) return;
        try {
            await api.patch(`/productos/${editandoProducto.id}`, {
                name: editandoProducto.name,
                description: editandoProducto.description,
                category: editandoProducto.category,
                purchase_price: parseFloat(editandoProducto.purchase_price),
                sale_price: parseFloat(editandoProducto.sale_price)
            });
            setEditandoProducto(null);
            cargarDatos();
            alert("✅ Producto actualizado correctamente");
        } catch (error) {
            console.error(error);
            alert("❌ Error al actualizar producto");
        }
    };

    const crearUsuario = async (e) => {
        e.preventDefault();
        if (!nuevoUsuario.username || !nuevoUsuario.password) {
            alert("❌ Usuario y contraseña son requeridos");
            return;
        }
        try {
            await api.post('/auth/register', {
                username: nuevoUsuario.username,
                password: nuevoUsuario.password,
                role: nuevoUsuario.role
            });
            setNuevoUsuario({ username: '', password: '', role: 'vendedor' });
            cargarUsuarios();
            alert("✅ Usuario creado correctamente");
        } catch (error) { 
            alert("❌ Error al crear usuario: " + (error.response?.data?.detail || error.message)); 
        }
    };

    const cargarUsuarios = async () => {
        try {
            const res = await api.get('/auth/usuarios');
            setUsuarios(res.data);
        } catch (err) {
            console.error("Error cargando usuarios:", err);
        }
    };

    const cargarEstadisticas = async () => {
        try {
            const [resResumen, resProductos] = await Promise.all([
                api.get('/ventas/estadisticas/resumen', { params: { periodo: periodoEstadistica } }),
                api.get('/ventas/estadisticas/por-producto', { params: { periodo: periodoEstadistica } })
            ]);
            setEstadisticas(resResumen.data);
            setEstadisticasProductos(resProductos.data);
        } catch (err) {
            console.error("Error cargando estadísticas:", err);
        }
    };

    const sumarStock = async (prodId) => {
        const input = document.getElementById(`input-stock-${prodId}`);
        const cantidad = parseFloat(input.value);
        if (!cantidad || cantidad <= 0) return alert("Ingresa una cantidad válida");
        try {
            await api.post('/inventario/movimiento', {
                product_id: prodId, quantity: cantidad, type: 'ingreso', observation: 'Carga manual panel admin'
            });
            input.value = '';
            await cargarDatos();
        } catch (err) { alert("Error al actualizar stock"); }
    };

    // --- LÓGICA DE PUNTO DE VENTA ---
    const agregarAlCarrito = (producto) => {
        const existe = carrito.find(item => item.id === producto.id);
        if (existe) {
            setCarrito(carrito.map(item => item.id === producto.id ? { ...item, cantidad: item.cantidad + 1 } : item));
        } else {
            setCarrito([...carrito, { ...producto, cantidad: 1 }]);
        }
    };

    const registrarVentaAdmin = async () => {
        if (carrito.length === 0) return alert("El carrito está vacío");
        try {
            const totalVenta = carrito.reduce((acc, item) => acc + (item.sale_price * item.cantidad), 0);
            const resPedido = await api.post('/ventas/pedido-nuevo', {
                client_name: cliente.name || "Venta Directa Admin",
                client_phone: cliente.phone,
                client_address: cliente.address,
                total_estimated: totalVenta,
                observations: "Venta registrada desde Panel Admin",
                items: carrito.map(item => ({
                    product_id: item.id,
                    product_name: item.name,
                    quantity: item.cantidad,
                    price_at_time: item.sale_price
                }))
            });

            // Descontar stock inmediatamente ya que viene del módulo de venta
            const productosADescontar = carrito.map(item => ({
                product_id: item.id,
                quantity: item.cantidad,
                type: 'egreso',
                observation: `Despacho Pedido #${resPedido.data.id}`
            }));
            
            await api.post(`/ventas/despachar/${resPedido.data.id}?desde_modulo_venta=true`, productosADescontar);

            alert("✅ Venta registrada y completada");
            setCarrito([]);
            setCliente({ name: '', phone: '000', address: 'Local' });
            cargarDatos();
        } catch (err) {
            alert("Error al procesar la venta");
        }
    };

    return (
        <div className="min-h-screen bg-[#F4F7FE] text-slate-800 font-sans">

            {/* MODAL DE GESTIÓN DE PEDIDO */}
            {modalVenta && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
                    <div className="bg-white w-full max-w-2xl rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in duration-300">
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
                                                {modalVenta.status ? (
                                                    <input
                                                        type="number"
                                                        step="0.1"
                                                        className="w-20 p-2 bg-blue-50 border-none rounded-xl text-center font-black text-blue-600 outline-none focus:ring-2 focus:ring-blue-500"
                                                        value={item.quantity}
                                                        onChange={(e) => actualizarCantReal(item.product_id, e.target.value)}
                                                    />
                                                ) : (
                                                    <span className="font-black text-slate-900">{item.quantity}</span>
                                                )}
                                            </td>
                                            <td className="py-3 text-right">
                                                {modalVenta.status ? (
                                                    <input
                                                        type="number"
                                                        step="0.01"
                                                        className="w-24 p-2 bg-green-50 border-none rounded-xl text-right font-black text-green-600 outline-none focus:ring-2 focus:ring-green-500"
                                                        value={item.price_at_time}
                                                        onChange={(e) => actualizarPrecio(item.product_id, e.target.value)}
                                                    />
                                                ) : (
                                                    <span className="font-black text-slate-900">${item.price_at_time.toLocaleString()}</span>
                                                )}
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

            {/* MODAL DE EDITAR PRODUCTO */}
            {editandoProducto && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
                    <div className="bg-white w-full max-w-2xl rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in duration-300">
                        <div className="p-6 border-b flex justify-between items-center bg-slate-50">
                            <h2 className="text-xl font-black text-slate-900">Editar Producto: {editandoProducto.name}</h2>
                            <button onClick={() => setEditandoProducto(null)} className="p-2 hover:bg-slate-200 rounded-full transition-colors"><X size={20} /></button>
                        </div>
                        <form onSubmit={guardarEdicionProducto} className="p-6 space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-1">
                                    <label className="text-[10px] font-black text-slate-400 uppercase ml-1">Nombre</label>
                                    <input 
                                        type="text" 
                                        className="w-full p-4 bg-slate-50 rounded-2xl border-none outline-none font-medium focus:ring-2 focus:ring-blue-500"
                                        value={editandoProducto.name}
                                        onChange={e => setEditandoProducto({ ...editandoProducto, name: e.target.value })}
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-black text-slate-400 uppercase ml-1">Categoría</label>
                                    <input 
                                        type="text" 
                                        className="w-full p-4 bg-slate-50 rounded-2xl border-none outline-none font-medium focus:ring-2 focus:ring-blue-500"
                                        value={editandoProducto.category}
                                        onChange={e => setEditandoProducto({ ...editandoProducto, category: e.target.value })}
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-black text-slate-400 uppercase ml-1">Precio Compra</label>
                                    <input 
                                        type="number" 
                                        step="0.01"
                                        className="w-full p-4 bg-slate-50 rounded-2xl border-none outline-none font-black text-red-400 focus:ring-2 focus:ring-red-500"
                                        value={editandoProducto.purchase_price}
                                        onChange={e => setEditandoProducto({ ...editandoProducto, purchase_price: e.target.value })}
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-black text-slate-400 uppercase ml-1">Precio Venta</label>
                                    <input 
                                        type="number" 
                                        step="0.01"
                                        className="w-full p-4 bg-slate-50 rounded-2xl border-none outline-none font-black text-blue-600 focus:ring-2 focus:ring-blue-500"
                                        value={editandoProducto.sale_price}
                                        onChange={e => setEditandoProducto({ ...editandoProducto, sale_price: e.target.value })}
                                    />
                                </div>
                            </div>
                            <div className="space-y-1">
                                <label className="text-[10px] font-black text-slate-400 uppercase ml-1">Descripción</label>
                                <textarea 
                                    className="w-full p-4 bg-slate-50 rounded-2xl border-none outline-none font-medium min-h-[80px] resize-none focus:ring-2 focus:ring-blue-500"
                                    value={editandoProducto.description}
                                    onChange={e => setEditandoProducto({ ...editandoProducto, description: e.target.value })}
                                />
                            </div>
                            <div className="flex gap-4">
                                <button 
                                    type="submit"
                                    className="flex-1 bg-blue-600 text-white py-3 rounded-2xl font-black shadow-lg hover:bg-blue-700 transition-all flex justify-center items-center gap-2"
                                >
                                    <CheckCircle size={20} /> Guardar Cambios
                                </button>
                                <button 
                                    type="button"
                                    onClick={() => setEditandoProducto(null)}
                                    className="flex-1 bg-slate-100 text-slate-600 py-3 rounded-2xl font-black hover:bg-slate-200 transition-all"
                                >
                                    Cancelar
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* HEADER */}
            <header className="bg-white/80 backdrop-blur-md border-b border-slate-200 p-4 flex justify-between items-center sticky top-0 z-50">
                <div className="flex items-center gap-3">
                    <div className="bg-blue-600 p-2 rounded-xl shadow-lg shadow-blue-200"><Package className="text-white" size={20} /></div>
                    <span className="font-bold text-xl tracking-tight">ADMIN<span className="text-blue-600">PRO</span></span>
                </div>
                <div className="flex bg-slate-100 p-1 rounded-2xl border border-slate-200">
                    <button onClick={() => setActiveTab('inventario')} className={`px-6 py-2 rounded-xl font-bold flex items-center gap-2 transition-all ${activeTab === 'inventario' ? 'bg-white shadow-sm text-blue-600' : 'text-slate-500'}`}><LayoutDashboard size={18} /> Inventario</button>
                    <button onClick={() => setActiveTab('vendedor')} className={`px-6 py-2 rounded-xl font-bold flex items-center gap-2 transition-all ${activeTab === 'vendedor' ? 'bg-white shadow-sm text-blue-600' : 'text-slate-500'}`}><ShoppingCart size={18} /> Punto de Venta</button>
                    <button onClick={() => setActiveTab('usuarios')} className={`px-6 py-2 rounded-xl font-bold flex items-center gap-2 transition-all ${activeTab === 'usuarios' ? 'bg-white shadow-sm text-blue-600' : 'text-slate-500'}`}><User size={18} /> Usuarios</button>
                    <button onClick={() => setActiveTab('estadisticas')} className={`px-6 py-2 rounded-xl font-bold flex items-center gap-2 transition-all ${activeTab === 'estadisticas' ? 'bg-white shadow-sm text-blue-600' : 'text-slate-500'}`}><LayoutDashboard size={18} /> Estadísticas</button>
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
                    <button onClick={() => { localStorage.removeItem('token'); navigate('/') }} className="bg-red-50 text-red-500 px-4 py-2 rounded-xl font-bold flex items-center gap-2 hover:bg-red-500 hover:text-white transition-all"><LogOut size={18} /> Salir</button>
                </div>
            </header>

            <main className="max-w-7xl mx-auto p-6">
                {activeTab === 'vendedor' ? (
                    <div className="animate-in fade-in duration-500 space-y-10">
                        <div>
                            <h1 className="text-3xl font-black text-slate-900">Módulo de Ventas</h1>
                            <p className="text-slate-500 font-medium">Facturación directa y control de pedidos</p>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                            {/* Búsqueda y Selección */}
                            <div className="lg:col-span-8 space-y-6">
                                <div className="flex gap-4">
                                    <div className="relative flex-1">
                                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                                        <input 
                                            type="text" 
                                            placeholder="Buscar producto..." 
                                            className="w-full pl-12 pr-4 py-4 bg-white rounded-2xl shadow-sm border border-slate-200 outline-none text-lg font-medium" 
                                            value={filtro}
                                            onChange={(e) => setFiltro(e.target.value)} 
                                        />
                                    </div>
                                    <select 
                                        value={filtroCategoria}
                                        onChange={(e) => setFiltroCategoria(e.target.value)}
                                        className="px-4 py-4 bg-white rounded-2xl shadow-sm border border-slate-200 outline-none text-lg font-medium cursor-pointer"
                                    >
                                        <option value="">Todas las categorías</option>
                                        {categorias.map(cat => (
                                            <option key={cat} value={cat}>{cat}</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                                    {productos
                                        .filter(p => {
                                            const coincideNombre = p.name.toLowerCase().includes(filtro.toLowerCase());
                                            const coincideCategoria = !filtroCategoria || p.category === filtroCategoria;
                                            return coincideNombre && coincideCategoria;
                                        })
                                        .map(p => (
                                        <div key={p.id} onClick={() => (p.stock?.current_quantity > 0) && agregarAlCarrito(p)} className="p-5 rounded-[2rem] bg-white border border-slate-100 shadow-sm hover:shadow-xl transition-all cursor-pointer">
                                            <div className="flex justify-between items-start mb-1">
                                                <span className="text-[10px] font-bold text-slate-400 uppercase">Stock: {p.stock?.current_quantity || 0}</span>
                                                <span className="text-[10px] font-bold text-blue-400 uppercase bg-blue-50 px-2 py-1 rounded-lg">{p.category}</span>
                                            </div>
                                            <h3 className="text-lg font-bold text-slate-800 truncate">{p.name}</h3>
                                            <p className="text-2xl font-black text-blue-600 mt-2">${p.sale_price.toLocaleString()}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Carrito de Venta Directa */}
                            <div className="lg:col-span-4">
                                <div className="bg-white p-6 rounded-[2.5rem] shadow-xl border border-slate-100 sticky top-28">
                                    <h2 className="text-xl font-bold mb-6 flex items-center gap-2"><ShoppingCart className="text-blue-600" size={20} /> Detalle de Venta</h2>
                                    <input type="text" placeholder="Nombre del Cliente" className="w-full p-3 bg-slate-50 rounded-xl mb-6 outline-none font-semibold" value={cliente.name} onChange={e => setCliente({ ...cliente, name: e.target.value })} />

                                    <div className="space-y-3 max-h-[30vh] overflow-y-auto mb-6 pr-2">
                                        {carrito.map(item => (
                                            <div key={item.id} className="p-3 bg-slate-50 rounded-2xl flex justify-between items-center">
                                                <div className="font-bold text-slate-700 text-sm truncate w-24">{item.name}</div>
                                                <div className="flex items-center gap-2 bg-white rounded-lg p-1 border border-slate-200">
                                                    <button onClick={() => setCarrito(carrito.map(i => i.id === item.id ? { ...i, cantidad: Math.max(0, i.cantidad - 1) } : i))}><Minus size={12} /></button>
                                                    <span className="text-xs font-black">{item.cantidad}</span>
                                                    <button onClick={() => agregarAlCarrito(item)}><Plus size={12} /></button>
                                                </div>
                                                <div className="font-black text-blue-600 text-sm">${(item.sale_price * item.cantidad).toLocaleString()}</div>
                                            </div>
                                        ))}
                                    </div>

                                    <div className="pt-4 border-t border-slate-100">
                                        <div className="flex justify-between mb-4"><span className="text-slate-400 font-bold text-xs uppercase">Total</span><span className="text-2xl font-black">${carrito.reduce((acc, item) => acc + (item.sale_price * item.cantidad), 0).toLocaleString()}</span></div>
                                        <button onClick={registrarVentaAdmin} className="w-full bg-blue-600 text-white py-4 rounded-2xl font-bold shadow-lg shadow-blue-200">Registrar Venta</button>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* PEDIDOS PENDIENTES */}
                        {pedidosPendientes.length > 0 && (
                            <section className="bg-amber-50 border-2 border-amber-200 p-8 rounded-[2.5rem] shadow-sm">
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
                                                    <p className="text-[10px] text-slate-400 font-bold uppercase">Pedido #{venta.id}</p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-6">
                                                <span className="font-black text-slate-900 text-lg">${venta.total_estimated.toLocaleString()}</span>
                                                <button onClick={() => abrirDetalleVenta(venta)} className="p-3 rounded-xl transition-all shadow-md flex items-center gap-2 font-bold bg-blue-600 text-white hover:bg-blue-700">
                                                    <Edit3 size={18} /> Gestionar
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </section>
                        )}

                        {/* HISTORIAL Y GESTIÓN DE PEDIDOS */}
                        <section className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-100">
                            <div className="flex items-center justify-between mb-8">
                                <h2 className="text-2xl font-black text-slate-800 flex items-center gap-3"><Clock className="text-blue-500" size={24} /> Gestión de Pedidos</h2>
                                <div className="flex items-center gap-3">
                                    <Calendar className="text-slate-400" size={20} />
                                    <input
                                        type="date"
                                        value={filtroFecha}
                                        onChange={(e) => setFiltroFecha(e.target.value)}
                                        className="px-4 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                                    />
                                    {filtroFecha && (
                                        <button
                                            onClick={() => setFiltroFecha('')}
                                            className="px-4 py-2 bg-slate-100 text-slate-600 rounded-xl font-bold hover:bg-slate-200 transition-all"
                                        >
                                            Limpiar
                                        </button>
                                    )}
                                </div>
                            </div>
                            <div className="grid gap-3">
                                {historial.map(venta => (
                                    <div key={venta.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-transparent hover:border-slate-200 transition-all">
                                        <div className="flex items-center gap-4">
                                            <div className="bg-white p-3 rounded-xl font-bold text-blue-600 shadow-sm text-sm border border-slate-100">{new Date(venta.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                                            <div>
                                                <p className="font-bold text-slate-700">{venta.client_name}</p>
                                                <p className="text-[10px] text-slate-400 font-bold uppercase">Pedido #{venta.id}</p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-6">
                                            <div className="text-right">
                                                <p className="font-black text-slate-900 text-lg">${venta.total_estimated.toLocaleString()}</p>
                                                <span className={`px-4 py-1 rounded-xl text-[10px] font-bold uppercase ${venta.status ? 'bg-amber-100 text-amber-600' : 'bg-emerald-100 text-emerald-600'}`}>
                                                    {venta.status ? 'Pendiente' : 'Completado'}
                                                </span>
                                            </div>
                                            <button onClick={() => abrirDetalleVenta(venta)} className={`p-3 rounded-xl transition-all shadow-md flex items-center gap-2 font-bold ${venta.status ? 'bg-blue-600 text-white' : 'bg-white text-slate-400 hover:text-blue-600'}`}>
                                                {venta.status ? <Edit3 size={18} /> : <Eye size={18} />}
                                                {venta.status ? 'Gestionar' : 'Ver'}
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </section>
                    </div>
                ) : activeTab === 'usuarios' ? (
                    /* SECCIÓN DE USUARIOS */
                    <div className="space-y-6 animate-in fade-in duration-500">
                        <section className="bg-white p-8 rounded-[2rem] shadow-sm border border-slate-100">
                            <h2 className="text-xl font-black mb-6 flex items-center gap-2 text-slate-800"><PlusCircle className="text-blue-600" /> Crear Usuario</h2>
                            <form onSubmit={crearUsuario} className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                <div className="space-y-1">
                                    <label className="text-[10px] font-black text-slate-400 uppercase ml-1">Usuario</label>
                                    <input required className="w-full p-4 bg-slate-50 rounded-2xl border-none outline-none font-medium focus:ring-2 focus:ring-blue-500"
                                        value={nuevoUsuario.username} onChange={e => setNuevoUsuario({ ...nuevoUsuario, username: e.target.value })} placeholder="Ej: juan_vendedor" />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-black text-slate-400 uppercase ml-1">Contraseña</label>
                                    <input required type="password" className="w-full p-4 bg-slate-50 rounded-2xl border-none outline-none font-medium focus:ring-2 focus:ring-blue-500"
                                        value={nuevoUsuario.password} onChange={e => setNuevoUsuario({ ...nuevoUsuario, password: e.target.value })} placeholder="•••••••" />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-black text-slate-400 uppercase ml-1">Rol</label>
                                    <select required className="w-full p-4 bg-slate-50 rounded-2xl border-none outline-none font-bold focus:ring-2 focus:ring-blue-500"
                                        value={nuevoUsuario.role} onChange={e => setNuevoUsuario({ ...nuevoUsuario, role: e.target.value })}>
                                        <option value="vendedor">Vendedor</option>
                                        <option value="admin">Administrador</option>
                                    </select>
                                </div>
                                <div className="flex items-end">
                                    <button className="w-full bg-blue-600 text-white py-4 rounded-2xl font-black shadow-lg flex justify-center items-center gap-2 hover:bg-blue-700 transition-all">
                                        <Plus size={20} /> Crear Usuario
                                    </button>
                                </div>
                            </form>
                        </section>

                        <section className="bg-white p-8 rounded-[2rem] shadow-sm border border-slate-100">
                            <h2 className="text-xl font-black mb-6 flex items-center gap-2 text-slate-800"><User size={20} className="text-blue-600" /> Usuarios Registrados</h2>
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="border-b-2 border-slate-200">
                                            <th className="text-left py-3 px-4 font-black text-slate-600">Usuario</th>
                                            <th className="text-left py-3 px-4 font-black text-slate-600">Rol</th>
                                            <th className="text-left py-3 px-4 font-black text-slate-600">Estado</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {usuarios.map((user, idx) => (
                                            <tr key={idx} className="border-b border-slate-100 hover:bg-slate-50">
                                                <td className="py-3 px-4 font-medium text-slate-900">{user.username}</td>
                                                <td className="py-3 px-4">
                                                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${user.role === 'admin' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'}`}>
                                                        {user.role === 'admin' ? '👑 Admin' : '🛍️ Vendedor'}
                                                    </span>
                                                </td>
                                                <td className="py-3 px-4">
                                                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-green-100 text-green-700">Activo</span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </section>
                    </div>
                ) : activeTab === 'estadisticas' ? (
                    /* SECCIÓN DE ESTADÍSTICAS */
                    <div className="space-y-6 animate-in fade-in duration-500">
                        <section className="bg-white p-8 rounded-[2rem] shadow-sm border border-slate-100">
                            <div className="flex items-center justify-between mb-8">
                                <h2 className="text-xl font-black flex items-center gap-2 text-slate-800"><LayoutDashboard className="text-blue-600" /> Estadísticas de Ventas</h2>
                                <div className="flex gap-4 items-center">
                                    <select 
                                        value={periodoEstadistica} 
                                        onChange={(e) => setPeriodoEstadistica(e.target.value)}
                                        className="px-4 py-2 bg-slate-50 rounded-lg border border-slate-200 font-bold text-slate-700"
                                    >
                                        <option value="hoy">Hoy</option>
                                        <option value="semana">Esta Semana</option>
                                        <option value="mes">Este Mes</option>
                                        <option value="todo">Todo</option>
                                    </select>
                                    <button 
                                        onClick={cargarEstadisticas}
                                        className="bg-blue-600 text-white px-6 py-2 rounded-lg font-bold hover:bg-blue-700 transition-all flex items-center gap-2"
                                    >
                                        <RefreshCw size={18} /> Actualizar
                                    </button>
                                </div>
                            </div>

                            {estadisticas && (
                                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                                    <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-6 rounded-2xl border border-blue-200">
                                        <p className="text-sm font-bold text-blue-600 uppercase tracking-wide">Pedidos</p>
                                        <p className="text-4xl font-black text-blue-900 mt-2">{estadisticas.total_pedidos}</p>
                                    </div>
                                    <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 p-6 rounded-2xl border border-emerald-200">
                                        <p className="text-sm font-bold text-emerald-600 uppercase tracking-wide">Total Vendido</p>
                                        <p className="text-4xl font-black text-emerald-900 mt-2">${estadisticas.total_vendido?.toFixed(2) || '0.00'}</p>
                                    </div>
                                    <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-6 rounded-2xl border border-purple-200">
                                        <p className="text-sm font-bold text-purple-600 uppercase tracking-wide">Promedio por Pedido</p>
                                        <p className="text-4xl font-black text-purple-900 mt-2">${estadisticas.promedio_pedido?.toFixed(2) || '0.00'}</p>
                                    </div>
                                    <div className="bg-gradient-to-br from-orange-50 to-orange-100 p-6 rounded-2xl border border-orange-200">
                                        <p className="text-sm font-bold text-orange-600 uppercase tracking-wide">Período</p>
                                        <p className="text-2xl font-black text-orange-900 mt-2 capitalize">{estadisticas.periodo}</p>
                                    </div>
                                </div>
                            )}
                        </section>

                        {estadisticasProductos.length > 0 && (
                            <section className="bg-white p-8 rounded-[2rem] shadow-sm border border-slate-100">
                                <h2 className="text-xl font-black mb-6 flex items-center gap-2 text-slate-800"><Package className="text-blue-600" /> Productos Más Vendidos</h2>
                                <div className="overflow-x-auto">
                                    <table className="w-full text-sm">
                                        <thead>
                                            <tr className="border-b-2 border-slate-200">
                                                <th className="text-left py-3 px-4 font-black text-slate-600">Producto</th>
                                                <th className="text-right py-3 px-4 font-black text-slate-600">Transacciones</th>
                                                <th className="text-right py-3 px-4 font-black text-slate-600">Unidades</th>
                                                <th className="text-right py-3 px-4 font-black text-slate-600">Ingresos</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {estadisticasProductos.map((prod, idx) => (
                                                <tr key={idx} className="border-b border-slate-100 hover:bg-slate-50">
                                                    <td className="py-3 px-4 font-medium text-slate-900">{prod.producto}</td>
                                                    <td className="py-3 px-4 text-right text-slate-700">{prod.cantidad_transacciones}</td>
                                                    <td className="py-3 px-4 text-right text-slate-700">{prod.unidades_totales}</td>
                                                    <td className="py-3 px-4 text-right font-bold text-emerald-600">${prod.ingresos?.toFixed(2) || '0.00'}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </section>
                        )}
                    </div>
                ) : (
                    /* SECCIÓN DE INVENTARIO */
                    <div className="space-y-6 animate-in fade-in duration-500">
                        <section className="bg-white p-8 rounded-[2rem] shadow-sm border border-slate-100">
                            <h2 className="text-xl font-black mb-6 flex items-center gap-2 text-slate-800"><PlusCircle className="text-blue-600" /> Nuevo Producto</h2>
                            <form onSubmit={guardarProducto} className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                <div className="space-y-1">
                                    <label className="text-[10px] font-black text-slate-400 uppercase ml-1">Nombre</label>
                                    <input required className="w-full p-4 bg-slate-50 rounded-2xl border-none outline-none font-medium focus:ring-2 focus:ring-blue-500"
                                        value={nuevoProd.name} onChange={e => setNuevoProd({ ...nuevoProd, name: e.target.value })} placeholder="Ej: Papa Criolla" />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-black text-slate-400 uppercase ml-1">Categoría</label>
                                    <input required className="w-full p-4 bg-slate-50 rounded-2xl border-none outline-none font-medium focus:ring-2 focus:ring-blue-500"
                                        value={nuevoProd.category} onChange={e => setNuevoProd({ ...nuevoProd, category: e.target.value })} placeholder="Verduras" />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-black text-slate-400 uppercase ml-1">Medida</label>
                                    <select required className="w-full p-4 bg-slate-50 rounded-2xl border-none outline-none font-bold focus:ring-2 focus:ring-blue-500"
                                        value={nuevoProd.unit_measure} onChange={e => setNuevoProd({ ...nuevoProd, unit_measure: e.target.value })}>
                                        <option value="">Seleccionar medida...</option>
                                        {medidas.map(m => (
                                            <option key={m.id} value={m.id.toString()}>
                                                {m.name} ({m.abbreviation})
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div className="md:col-span-3 space-y-1">
                                    <label className="text-[10px] font-black text-slate-400 uppercase ml-1 flex items-center gap-1"><AlignLeft size={12} /> Descripción</label>
                                    <textarea className="w-full p-4 bg-slate-50 rounded-2xl border-none outline-none font-medium min-h-[80px] resize-none"
                                        value={nuevoProd.description} onChange={e => setNuevoProd({ ...nuevoProd, description: e.target.value })} placeholder="Detalles..." />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-black text-slate-400 uppercase ml-1">Costo</label>
                                    <input required type="number" className="w-full p-4 bg-slate-50 rounded-2xl border-none outline-none font-black text-red-400"
                                        value={nuevoProd.purchase_price} onChange={e => setNuevoProd({ ...nuevoProd, purchase_price: e.target.value })} />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-black text-slate-400 uppercase ml-1">Venta</label>
                                    <input required type="number" className="w-full p-4 bg-slate-50 rounded-2xl border-none outline-none font-black text-blue-600"
                                        value={nuevoProd.sale_price} onChange={e => setNuevoProd({ ...nuevoProd, sale_price: e.target.value })} />
                                </div>
                                <div className="flex items-end">
                                    <button className="w-full bg-slate-900 text-white py-4 rounded-2xl font-black shadow-lg flex justify-center items-center gap-2">
                                        <PlusCircle size={20} /> Guardar Producto
                                    </button>
                                </div>
                            </form>
                        </section>

                        <section className="bg-white rounded-[2rem] shadow-sm border border-slate-100 p-6">
                            <div className="flex justify-between items-center mb-6">
                                <h2 className="text-xl font-black text-slate-800 flex items-center gap-2"><Package className="text-blue-600" /> Existencias</h2>
                                <button onClick={cargarDatos} className="p-3 bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors">
                                    <RefreshCw size={20} className={loading ? "animate-spin" : ""} />
                                </button>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-separate border-spacing-y-3">
                                    <thead>
                                        <tr className="text-slate-400 text-[10px] font-black uppercase px-4">
                                            <th className="pb-2 pl-4">Producto</th>
                                            <th className="pb-2 text-center">Stock</th>
                                            <th className="pb-2">Precios</th>
                                            <th className="pb-2 text-right pr-4">Acción</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {productos.map(p => (
                                            <tr key={p.id} className="bg-white group">
                                                <td className="p-4 rounded-l-3xl border-y border-l border-slate-50 group-hover:bg-slate-50">
                                                    <div className="font-black text-slate-800">{p.name}</div>
                                                    <div className="text-[10px] font-bold text-slate-400 uppercase">{p.category}</div>
                                                </td>
                                                <td className="p-4 border-y border-slate-50 text-center group-hover:bg-slate-50">
                                                    <span className="bg-blue-50 text-blue-600 px-4 py-2 rounded-2xl font-black text-lg">{p.stock?.current_quantity || 0}</span>
                                                </td>
                                                <td className="p-4 border-y border-slate-50 group-hover:bg-slate-50">
                                                    <div className="text-[10px] font-bold text-red-300 uppercase leading-none">C: ${p.purchase_price}</div>
                                                    <div className="text-lg font-black text-blue-600">V: ${p.sale_price}</div>
                                                </td>
                                                <td className="p-4 rounded-r-3xl border-y border-r border-slate-50 text-right group-hover:bg-slate-50">
                                                    <div className="flex justify-end gap-2">
                                                        <div className="bg-slate-100 flex items-center p-1 rounded-xl border border-slate-200">
                                                            <input type="number" id={`input-stock-${p.id}`} className="w-10 bg-transparent text-center font-bold text-sm outline-none" placeholder="+" />
                                                            <button onClick={() => sumarStock(p.id)} className="bg-white p-1 shadow-sm rounded-lg text-blue-600 hover:bg-blue-600 hover:text-white transition-all"><Plus size={16} /></button>
                                                        </div>
                                                        <button onClick={() => abrirEditarProducto(p)} className="p-2 text-slate-300 hover:text-blue-600 transition-colors"><Edit3 size={20} /></button>
                                                        <button className="p-2 text-slate-200 hover:text-red-500"><Trash2 size={20} /></button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </section>
                    </div>
                )}
            </main>
        </div>
    );
};

export default AdminPanel;