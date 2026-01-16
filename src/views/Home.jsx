import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import CheckoutModal from '../components/CheckoutModal';
import { Link } from 'react-router-dom';
import { User, ShoppingBasket, ChevronRight, Search, Filter } from 'lucide-react';

const Home = () => {
  const [productos, setProductos] = useState([]);
  const [carrito, setCarrito] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [filtro, setFiltro] = useState('');
  const [filtroCategoria, setFiltroCategoria] = useState('');
  const [categorias, setCategorias] = useState([]);

  useEffect(() => {
    api.get('/productos/')
      .then(res => {
        setProductos(res.data);
        // Extraer categorías únicas de los productos
        const catsUnicas = [...new Set(res.data.map(p => p.category).filter(Boolean))];
        setCategorias(catsUnicas);
      })
      .catch(err => console.log(err));
  }, []);

  const agregarAlCarrito = (producto, cantidad) => {
    if (cantidad <= 0 || isNaN(cantidad)) {
      setCarrito(carrito.filter(item => item.id !== producto.id));
      return;
    }
    const itemExistente = carrito.find(item => item.id === producto.id);
    if (itemExistente) {
      setCarrito(carrito.map(item =>
        item.id === producto.id ? { ...item, cantidad } : item
      ));
    } else {
      setCarrito([...carrito, { ...producto, cantidad }]);
    }
  };

  const totalPedido = carrito.reduce((acc, item) => acc + (item.sale_price * item.cantidad), 0);

  // Filtrar productos por nombre y categoría
  const productosFiltrados = productos.filter(prod => {
    const coincideNombre = prod.name.toLowerCase().includes(filtro.toLowerCase());
    const coincideCategoria = !filtroCategoria || prod.category === filtroCategoria;
    return coincideNombre && coincideCategoria;
  });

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

        {/* GRID DE PRODUCTOS SIMÉTRICO */}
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {productosFiltrados.map(prod => (
            <div key={prod.id} className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-slate-100 flex flex-col justify-between h-[280px] hover:shadow-xl hover:shadow-green-900/5 transition-all duration-300 group">
              
              {/* Parte Superior: Info */}
              <div>
                <div className="flex justify-between items-start mb-3">
                  <span className="text-[10px] uppercase bg-green-50 px-3 py-1 rounded-full font-black text-green-600 tracking-wider">
                    {prod.category}
                  </span>
                  <span className="text-[10px] font-bold text-slate-300">DISPONIBLE</span>
                </div>
                <h3 className="font-black text-2xl text-slate-800 group-hover:text-green-600 transition-colors mb-2">{prod.name}</h3>
                <p className="text-slate-400 text-sm font-medium line-clamp-2 leading-relaxed">
                  {prod.description || "Producto fresco de la mejor calidad seleccionado para ti."}
                </p>
              </div>

              {/* Parte Inferior: Precio y Cantidad */}
              <div className="flex items-center justify-between bg-slate-50 p-4 rounded-[1.8rem] border border-slate-100 mt-4">
                <div className="flex flex-col">
                  <span className="text-[10px] font-black text-slate-400 uppercase leading-none mb-1">Precio</span>
                  <span className="text-green-600 font-black text-xl">
                    ${prod.sale_price.toLocaleString()}
                    <span className="text-xs text-slate-400 font-bold">/{prod.unit_measure}</span>
                  </span>
                </div>
                
                <div className="relative">
                  <input
                    type="number"
                    step={prod.unit_measure === 'kg' ? "0.1" : "1"}
                    placeholder="0"
                    value={(() => {
                      const item = carrito.find(item => item.id === prod.id);
                      return item ? item.cantidad : '';
                    })()}
                    className="w-20 bg-white border-2 border-slate-200 rounded-xl py-2 px-2 text-center font-black text-slate-700 focus:border-green-500 focus:ring-4 focus:ring-green-500/10 outline-none transition-all"
                    onChange={(e) => {
                      const valor = e.target.value === '' ? 0 : parseFloat(e.target.value);
                      agregarAlCarrito(prod, isNaN(valor) ? 0 : valor);
                    }}
                  />
                </div>
              </div>
            </div>
            ))}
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
              // Limpiar el carrito después de enviar el pedido exitosamente
              setCarrito([]);
              // También limpiar los valores de los inputs de cantidad
              // Esto se hace automáticamente porque el carrito está vacío
            }}
          />
        )}
      </div>
    </div>
  );
};

export default Home;