import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Home from './views/Home';
import VendedorPanel from './views/VendedorPanel';
import Login from './views/Login';
import AdminPanel from './views/AdminPanel';

function App() {
  return (
    <Router>
      <div className="min-h-screen bg-gray-50">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/vendedor" element={<VendedorPanel />} />
          <Route path="/login" element={<Login />} />
          {/* DEJA SOLO ESTA RUTA PARA ADMIN */}
          <Route path="/admin" element={<AdminPanel />} /> 
        </Routes>
      </div>
    </Router>
  );
}

export default App;