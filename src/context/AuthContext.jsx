import { createContext, useState, useContext } from 'react';
import api from '../api/axios';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);

  const login = async (username, password) => {
    // Implementar la llamada a /token de FastAPI
    const params = new URLSearchParams();
    params.append('username', username);
    params.append('password', password);

    const res = await api.post('/token', params);
    localStorage.setItem('token', res.data.access_token);
    // Aquí podrías decodificar el JWT para saber el rol
    setUser({ username, role: 'vendedor' }); // Ejemplo simplificado
  };

  return (
    <AuthContext.Provider value={{ user, login }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);