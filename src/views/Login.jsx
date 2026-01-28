import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LogIn, AlertCircle, Loader } from 'lucide-react';

const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    // Validaciones básicas
    if (!username.trim() || !password.trim()) {
      setError('Usuario y contraseña son requeridos');
      setLoading(false);
      return;
    }

    try {
      const result = await login(username, password);
      
      // Redirigir según rol
      if (result.role === 'admin') {
        navigate('/admin');
      } else if (result.role === 'vendedor') {
        navigate('/vendedor');
      }
    } catch (err) {
      const errorMessage = err.response?.data?.detail || 'Error de conexión';
      setError(errorMessage);
      setPassword(''); // Limpiar contraseña por seguridad
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 p-4">
      <div className="w-full max-w-md">
        {/* Card principal */}
        <div className="bg-white rounded-3xl shadow-2xl p-8 border border-slate-100">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 rounded-2xl mb-4">
              <LogIn className="text-green-600" size={32} />
            </div>
            <h1 className="text-3xl font-black text-slate-900">
              Sinu<span className="text-green-600">Panel</span>
            </h1>
            <p className="text-slate-500 font-medium mt-2">Acceso al sistema</p>
          </div>

          {/* Formulario */}
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Error Message */}
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex items-start gap-3">
                <AlertCircle className="text-red-600 flex-shrink-0 mt-0.5" size={20} />
                <div>
                  <p className="font-bold text-red-900 text-sm">{error}</p>
                </div>
              </div>
            )}

            {/* Username Input */}
            <div>
              <label className="text-xs font-bold text-slate-500 uppercase ml-1 block mb-2">
                Usuario
              </label>
              <input
                type="text"
                placeholder="admin"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={loading}
                className="w-full px-5 py-3 border-2 border-slate-200 rounded-2xl focus:border-green-500 focus:ring-4 focus:ring-green-500/10 outline-none transition-all disabled:bg-slate-50 disabled:cursor-not-allowed font-medium"
                autoComplete="username"
              />
            </div>

            {/* Password Input */}
            <div>
              <label className="text-xs font-bold text-slate-500 uppercase ml-1 block mb-2">
                Contraseña
              </label>
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
                className="w-full px-5 py-3 border-2 border-slate-200 rounded-2xl focus:border-green-500 focus:ring-4 focus:ring-green-500/10 outline-none transition-all disabled:bg-slate-50 disabled:cursor-not-allowed font-medium"
                autoComplete="current-password"
              />
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-green-600 hover:bg-green-700 disabled:bg-slate-400 text-white font-black py-3 rounded-2xl transition-all transform hover:scale-105 active:scale-95 flex items-center justify-center gap-2 shadow-lg shadow-green-600/20"
            >
              {loading ? (
                <>
                  <Loader size={20} className="animate-spin" />
                  Verificando...
                </>
              ) : (
                <>
                  <LogIn size={20} />
                  Ingresar al Sistema
                </>
              )}
            </button>
          </form>

          {/* Footer */}
          <p className="text-center text-slate-400 text-xs font-medium mt-6">
            Sistema de Gestión de Tienda Sinu © 2024
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;