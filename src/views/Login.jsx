import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';

const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();

    // OAuth2 espera un formulario, no un JSON simple
    const params = new URLSearchParams();
    params.append('username', username);
    params.append('password', password);

    try {
      const res = await api.post('/token', params, {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        }
      });

      if (res.data) {
        const { access_token, role } = res.data;

        // Guardamos ambos en el navegador
        localStorage.setItem('token', access_token);
        localStorage.setItem('role', role);

        // Redirección inmediata
        if (role === 'admin') {
          navigate('/admin');
        } else {
          navigate('/vendedor');
        }
      }
    } catch (err) {
      console.error("Error en login:", err.response?.data);
      alert(err.response?.data?.detail || "Error de conexión");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
      <form onSubmit={handleSubmit} className="bg-white p-8 rounded-2xl shadow-lg w-full max-w-md">
        <h2 className="text-2xl font-bold mb-6 text-center text-gray-800">Panel de Control</h2>
        <div className="space-y-4">
          <input
            type="text"
            placeholder="Usuario"
            className="w-full p-3 border rounded-xl"
            value={username} // Vinculamos el valor
            onChange={(e) => setUsername(e.target.value)} // USAMOS setUsername
            required
          />
          <input
            type="password"
            placeholder="Contraseña"
            className="w-full p-3 border rounded-xl"
            value={password} // Vinculamos el valor
            onChange={(e) => setPassword(e.target.value)} // USAMOS setPassword
            required
          />
          <button type="submit" className="w-full bg-green-600 text-white py-3 rounded-xl font-bold hover:bg-green-700">
            Entrar al Sistema
          </button>
        </div>
      </form>
    </div>
  );
};

export default Login;