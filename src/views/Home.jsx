import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import presentacionesApi from '../api/presentaciones';
import CheckoutModal from '../components/CheckoutModal';
import { Link } from 'react-router-dom';
import { User, ShoppingBasket, ChevronRight, Search, Filter, ChevronDown, Zap } from 'lucide-react';

const Home = () => {
  const [productos, setProductos] = useState([]);
  const [carrito, setCarrito] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [filtro, setFiltro] = useState('');
  const [filtroCategoria, setFiltroCategoria] = useState('');
  const [categorias, setCategorias] = useState([]);
  const [presentacionesMap, setPresentacionesMap] = useState({});
  const [expandedProducts, setExpandedProducts] = useState({});

  // Cargar productos
  useEffect(() => {
    api.get('/productos/')
      .then(res => {
        setProductos(res.data);
        const catsUnicas = [...new Set(res.data.map(p => p.category).filter(Boolean))];
        setCategorias(catsUnicas);

        // Cargar presentaciones para cada producto
        res.data.forEach(prod => {
          presentacionesApi.obtenerPresentaciones(prod.id)
            .then(r => {
              setPresentacionesMap(prev => ({
                ...prev,
                [prod.id]: r.data
              }));
            })
            .catch(err => console.log('Error cargando presentaciones:', err));
        });
      })
      .catch(err => console.log(err));
  }, []);

  const agregarAlCarrito = (producto, presentacion, cantidad) => {
    const presentationId = presentacion?.id ?? null;

    if (!cantidad || cantidad <= 0) {
      setCarrito(prev =>
        prev.filter(item =>
          !(item.product_id === producto.id &&
            item.presentation_id === presentationId)
        )
      );
      return;
    }

    const itemExistente = carrito.find(item =>
      item.product_id === producto.id &&
      item.presentation_id === presentationId
    );

    const nuevoItem = {
      product_id: producto.id,
      presentation_id: presentationId,
      product_name: producto.name,
      presentation_description: presentacion?.description ?? null,
      quantity: cantidad,
      price_at_time: presentacion?.sale_price ?? producto.sale_price,
      unit_measure: presentacion?.unit_measure?.abbreviation ?? 'u'
    };

    if (itemExistente) {
      setCarrito(prev =>
        prev.map(item =>
          item.product_id === producto.id &&
            item.presentation_id === presentationId
            ? { ...item, quantity: cantidad }
            : item
        )
      );
    } else {
      setCarrito(prev => [...prev, nuevoItem]);
    }
  };

  const totalPedido = carrito.reduce((acc, item) => acc + ((item.price_at_time ?? 0) * item.quantity), 0);

  const productosFiltrados = productos.filter(prod => {
    const coincideNombre = prod.name.toLowerCase().includes(filtro.toLowerCase());
    const coincideCategoria = !filtroCategoria || prod.category === filtroCategoria;
    return coincideNombre && coincideCategoria;
  });

  const toggleProducto = (productId) => {
    setExpandedProducts(prev => ({
      ...prev,
      [productId]: !prev[productId]
    }));
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] p-6">
      <div className="max-w-6xl mx-auto">
        {/* HEADER MEJORADO */}
        <header className="flex justify-between items-center mb-10 bg-white p-5 rounded-[2rem] shadow-sm border border-slate-100">
          <div className="flex items-center gap-3">
            <div className="bg-green-600 p-2 rounded-xl">
              <ShoppingBasket className="text-white" size={24} />
            </div>
            <h1 className="text-2xl font-black text-slate-800 tracking-tight">Sinu<span className="text-green-600">Pedidos</span></h1>
          </div>

          <div className="flex items-center gap-4">
            <Link
              to="/login"
              className="flex items-center gap-2 text-slate-500 hover:text-green-600 transition-all font-bold text-sm bg-slate-50 px-4 py-2 rounded-xl border border-slate-100"
            >
              <User size={18} />
              Ingresar
            </Link>
          </div>
        </header>

        {/* TITULO DE SECCIÓN */}
        <div className="mb-8 ml-2">
          <h2 className="text-3xl font-black text-slate-900">Nuestros Productos</h2>
          <p className="text-slate-500 font-medium">Frescura del campo directo a tu casa</p>
        </div>

        {/* FILTROS */}
        <div className="mb-6 flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
            <input
              type="text"
              placeholder="Buscar producto..."
              value={filtro}
              onChange={(e) => setFiltro(e.target.value)}
              className="w-full pl-12 pr-4 py-4 bg-white rounded-2xl shadow-sm border border-slate-200 outline-none focus:ring-4 focus:ring-green-500/10 focus:border-green-500 transition-all text-lg font-medium"
            />
          </div>
          <div className="relative">
            <Filter className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
            <select
              value={filtroCategoria}
              onChange={(e) => setFiltroCategoria(e.target.value)}
              className="pl-12 pr-8 py-4 bg-white rounded-2xl shadow-sm border border-slate-200 outline-none focus:ring-4 focus:ring-green-500/10 focus:border-green-500 transition-all text-lg font-medium cursor-pointer appearance-none min-w-[200px]"
            >
              <option value="">Todas las categorías</option>
              {categorias.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
        </div>

        {/* GRID DE PRODUCTOS */}
        {productosFiltrados.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-slate-100">
            <p className="text-slate-400 font-medium text-lg">No se encontraron productos con los filtros seleccionados</p>
            <button
              onClick={() => {
                setFiltro('');
                setFiltroCategoria('');
              }}
              className="mt-4 text-green-600 hover:text-green-700 font-bold underline"
            >
              Limpiar filtros
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 pb-32">
            {productosFiltrados.map(prod => {
              const presentaciones = presentacionesMap[prod.id] || [];
              const isExpanded = expandedProducts[prod.id];

              return (
                <div key={prod.id} className="bg-white rounded-[2.5rem] shadow-sm border border-slate-100 overflow-hidden hover:shadow-xl hover:shadow-green-900/5 transition-all duration-300 flex flex-col">

                  {/* Header del Producto */}
                  <div className="p-6 pb-4">
                    <div className="flex justify-between items-start mb-3">
                      <span className="text-[10px] uppercase bg-green-50 px-3 py-1 rounded-full font-black text-green-600 tracking-wider">
                        {prod.category}
                      </span>
                      {presentaciones.length > 1 && (
                        <span className="flex items-center gap-1 text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-1 rounded-full">
                          <Zap size={12} /> {presentaciones.length} opciones
                        </span>
                      )}
                    </div>
                    <h3 className="font-black text-2xl text-slate-800 mb-1">{prod.name}</h3>
                    <p className="text-slate-400 text-sm font-medium line-clamp-2">
                      {prod.description || "Producto fresco de la mejor calidad seleccionado para ti."}
                    </p>
                  </div>

                  {/* Presentaciones */}
                  {presentaciones.length > 0 ? (
                    <div className="px-6 flex-1 flex flex-col">
                      {/* Mostrar solo la primera presentación si no está expandido */}
                      {presentaciones.slice(0, isExpanded ? presentaciones.length : 1).map((pres, idx) => {
                        const cartItem = carrito.find(item =>
                          item.product_id === prod.id && item.presentation_id === pres.id
                        );
                        const cantidad = cartItem ? cartItem.quantity : 0;

                        return (
                          <div key={pres.id} className={`pb-4 ${idx === 0 ? '' : 'pt-4 border-t border-slate-100'}`}>
                            <div className="flex justify-between items-start mb-3">
                              <div>
                                <p className="font-bold text-slate-800 text-sm">{pres.description || `Presentación ${idx + 1}`}</p>
                                <p className="text-[11px] text-slate-400">
                                  {pres.quantity}{pres.unit_measure?.abbreviation || 'u'}
                                </p>
                              </div>
                              <span className="text-green-600 font-black text-lg">
                                ${pres.sale_price.toLocaleString()}
                              </span>
                            </div>

                            {/* Input de cantidad */}
                            <div className="flex items-center gap-2">
                              <input
                                type="number"
                                step="1"
                                placeholder="0"
                                value={cantidad || ''}
                                className="flex-1 bg-slate-50 border-2 border-slate-200 rounded-lg py-2 px-3 text-center font-bold text-slate-700 focus:border-green-500 focus:ring-4 focus:ring-green-500/10 outline-none transition-all"
                                onChange={(e) => {
                                  const valor = e.target.value === '' ? 0 : parseFloat(e.target.value, 10);
                                  agregarAlCarrito(prod, pres, isNaN(valor) ? 0 : valor);
                                }}
                              />
                              {cantidad > 0 && (
                                <div className="bg-green-100 text-green-700 px-3 py-2 rounded-lg font-bold text-sm">
                                  ${(pres.sale_price * cantidad).toLocaleString()}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}

                      {/* Botón para expandir */}
                      {presentaciones.length > 1 && (
                        <button
                          onClick={() => toggleProducto(prod.id)}
                          className="mt-4 pt-4 border-t border-slate-100 w-full flex items-center justify-center gap-2 text-green-600 hover:text-green-700 font-bold text-sm transition-colors"
                        >
                          <ChevronDown
                            size={16}
                            className={`transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                          />
                          {isExpanded ? 'Ver menos opciones' : `Ver ${presentaciones.length - 1} más opciones`}
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="px-6 pb-6">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <p className="font-bold text-slate-800 text-sm">
                            Presentación única
                          </p>
                          <p className="text-[11px] text-slate-400">Unidad</p>
                        </div>
                        <span className="text-green-600 font-black text-lg">
                          ${(prod.sale_price ?? 0).toLocaleString()}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          step="1"
                          placeholder="0"
                          className="flex-1 bg-slate-50 border-2 border-slate-200 rounded-lg py-2 px-3 text-center font-bold text-slate-700 focus:border-green-500 focus:ring-4 focus:ring-green-500/10 outline-none transition-all"
                          onChange={(e) => {
                            const valor = e.target.value === '' ? 0 : parseInt(e.target.value, 10);
                            agregarAlCarrito(prod, null, isNaN(valor) ? 0 : valor);
                          }}
                        />
                      </div>
                    </div>
                  )}

                </div>
              );
            })}
          </div>
        )}

        {/* BOTÓN FLOTANTE DE PEDIDO */}
        {carrito.length > 0 && (
          <div className="fixed bottom-8 left-1/2 transform -translate-x-1/2 w-full max-w-md px-6 z-50 animate-in slide-in-from-bottom-10 duration-500">
            <button
              onClick={() => setIsModalOpen(true)}
              className="w-full bg-slate-900 text-white p-5 rounded-[2rem] shadow-2xl font-black flex justify-between items-center hover:bg-green-600 transition-all active:scale-95 group"
            >
              <div className="flex items-center gap-3">
                <div className="bg-white/20 p-2 rounded-xl group-hover:bg-white/40 transition-colors">
                  <ShoppingBasket size={20} />
                </div>
                <span className="text-sm">Ver mi Pedido ({carrito.length})</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-2xl">${totalPedido.toLocaleString()}</span>
                <ChevronRight size={20} className="opacity-50" />
              </div>
            </button>
          </div>
        )}

        {isModalOpen && (
          <CheckoutModal
            carrito={carrito}
            total={totalPedido}
            alCerrar={() => setIsModalOpen(false)}
            onPedidoEnviado={() => {
              setCarrito([]);
              setExpandedProducts({});
            }}
          />
        )}
      </div>
    </div>
  );
};

export default Home;