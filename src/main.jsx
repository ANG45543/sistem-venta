// src/main.jsx
import React, { useState } from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import { LoginPage } from './LoginPage.jsx';
import { supabase } from './supabaseClient';
import './index.css';

function Root() {
  const [usuarioActual, setUsuarioActual] = useState(null);
  const [permisosActual, setPermisosActual] = useState(null);

  const handleLogin = async (usuario) => {
    const { data: rolData, error } = await supabase
      .from('roles')
      .select('permisos')
      .eq('nombre', usuario.rol)
      .maybeSingle();

    if (error) {
      console.error('Error cargando permisos del rol:', error);
      setPermisosActual(null);
    } else {
      setPermisosActual(rolData?.permisos || {});
    }

    setUsuarioActual(usuario);
  };

  const handleLogout = () => {
    setUsuarioActual(null);
    setPermisosActual(null);
  };

  if (!usuarioActual) {
    return <LoginPage onLogin={handleLogin} />;
  }

  return (
    <App
      usuarioActual={usuarioActual}
      permisos={permisosActual}
      onLogout={handleLogout}
    />
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Root />
  </React.StrictMode>
);
