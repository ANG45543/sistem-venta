// src/App.jsx
import { useEffect, useState } from 'react';
import { supabase } from './supabaseClient';
import { VentasPage } from './VentasPage';
import { ProductosPage } from './ProductosPage';
import { HistorialPage } from './HistorialPage';
import { ProveedoresPage } from './ProveedoresPage';
import { UsuariosPage } from './UsuariosPage';
import { RolesPage } from './RolesPage';
import './App.css';

function App({ usuarioActual, permisos, onLogout }) {
  const [vista, setVista] = useState('dashboard');
  const [ventasHoy, setVentasHoy] = useState({ total: 0, cantidad: 0 });
  const [productosLowStock, setProductosLowStock] = useState([]);
  const [loading, setLoading] = useState(true);

  /**
   * Nueva función canAccess para permisos granulares.
   * @param {string} seccion - La sección a la que se intenta acceder (ej: 'productos')
   * @param {string} accion - La acción específica (ej: 'ver', 'crear', 'editar', 'eliminar'). Por defecto 'ver'.
   */
  const canAccess = (seccion, accion = 'ver') => {
    if (!permisos) return false;

    // Caso especial para Roles: permitir acceso si tiene permiso de usuarios (para no quedar bloqueado)
    if (seccion === 'roles' && accion === 'ver') {
      if (permisos.usuarios && (permisos.usuarios === true || permisos.usuarios.ver === true)) return true;
    }
    
    // Si los permisos vienen en el nuevo formato granular { productos: { ver: true, ... } }
    if (permisos[seccion] && typeof permisos[seccion] === 'object') {
      return permisos[seccion][accion] === true;
    }
    
    // Compatibilidad con formato antiguo (booleanos simples)
    if (typeof permisos[seccion] === 'boolean') {
      return permisos[seccion] === true;
    }

    return false;
  };

  const cargarDashboard = async () => {
    setLoading(true);

    const { data: ventasData, error: ventasError } = await supabase
      .from('ventas')
      .select('total, fecha');

    if (!ventasError && ventasData) {
      const hoy = new Date().toISOString().slice(0, 10);
      const ventasDeHoy = ventasData.filter(
        (v) => v.fecha.slice(0, 10) === hoy
      );
      const total = ventasDeHoy.reduce(
        (sum, v) => sum + Number(v.total),
        0
      );
      setVentasHoy({ total, cantidad: ventasDeHoy.length });
    } else {
      console.error('Error cargando ventas', ventasError);
    }

    const { data: productosData, error: productosError } = await supabase
      .from('productos')
      .select('*')
      .lte('stock_actual', 5)
      .order('stock_actual', { ascending: true });

    if (!productosError && productosData) {
      setProductosLowStock(productosData);
    } else {
      console.error('Error cargando productos', productosError);
    }

    setLoading(false);
  };

  useEffect(() => {
    if (vista === 'dashboard' && canAccess('dashboard')) {
      cargarDashboard();
    }
  }, [vista]);

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
    } catch (err) {
      console.error('Error al cerrar sesión en Supabase', err);
    }
    onLogout();
  };

  return (
    <div className="app-root">
      <aside className="sidebar">
        <div className="sidebar-title">Mi Tienda</div>
        <nav className="nav-list">
          {canAccess('dashboard') && (
            <button
              className={`nav-item ${vista === 'dashboard' ? 'active' : ''}`}
              onClick={() => setVista('dashboard')}
            >
              Dashboard
            </button>
          )}
          {canAccess('ventas') && (
            <button
              className={`nav-item ${vista === 'ventas' ? 'active' : ''}`}
              onClick={() => setVista('ventas')}
            >
              Ventas
            </button>
          )}
          {canAccess('productos') && (
            <button
              className={`nav-item ${vista === 'productos' ? 'active' : ''}`}
              onClick={() => setVista('productos')}
            >
              Productos
            </button>
          )}
          {canAccess('proveedores') && (
            <button
              className={`nav-item ${vista === 'proveedores' ? 'active' : ''}`}
              onClick={() => setVista('proveedores')}
            >
              Proveedores
            </button>
          )}
          {canAccess('usuarios') && (
            <button
              className={`nav-item ${vista === 'usuarios' ? 'active' : ''}`}
              onClick={() => setVista('usuarios')}
            >
              Usuarios
            </button>
          )}
          {canAccess('roles') && (
            <button
              className={`nav-item ${vista === 'roles' ? 'active' : ''}`}
              onClick={() => setVista('roles')}
            >
              Roles
            </button>
          )}
          {canAccess('historial') && (
            <button
              className={`nav-item ${vista === 'historial' ? 'active' : ''}`}
              onClick={() => setVista('historial')}
            >
              Historial
            </button>
          )}

          <button
            className="nav-item"
            onClick={handleLogout}
          >
            Cerrar sesión
          </button>
        </nav>
      </aside>

      <main className="main">
        <div className="main-inner">
          {vista === 'dashboard' && canAccess('dashboard') && (
            <>
              <header className="main-header">
                <h1 className="main-title">Dashboard</h1>
              </header>

              {loading ? (
                <p>Cargando dashboard...</p>
              ) : (
                <>
                  <div className="cards-row">
                    <div className="card">
                      <div className="card-title">Ventas de hoy</div>
                      <div className="card-value">
                        ${ventasHoy.total.toFixed(2)}
                      </div>
                    </div>
                    <div className="card">
                      <div className="card-title">Número de ventas hoy</div>
                      <div className="card-value">
                        {ventasHoy.cantidad}
                      </div>
                    </div>
                  </div>

                  <section>
                    <h2 className="section-title">Productos con poco stock</h2>
                    <div className="table-wrapper">
                      {productosLowStock.length === 0 ? (
                        <div style={{ padding: 12 }}>
                          No hay productos con poco stock.
                        </div>
                      ) : (
                        <table className="table">
                          <thead>
                            <tr>
                              <th>ID</th>
                              <th>Nombre</th>
                              <th>Stock</th>
                              <th>Código barras</th>
                            </tr>
                          </thead>
                          <tbody>
                            {productosLowStock.map((p) => (
                              <tr key={p.id}>
                                <td>{p.id}</td>
                                <td>{p.nombre}</td>
                                <td>{p.stock_actual}</td>
                                <td>{p.codigo_barras}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>
                  </section>
                </>
              )}
            </>
          )}

          {/* Pasar permisos a las páginas para que puedan controlar botones de crear/editar/eliminar */}
          {vista === 'ventas' && canAccess('ventas') && (
            <>
              <header className="main-header">
                <h1 className="main-title">Nueva venta</h1>
              </header>
              <VentasPage permisos={permisos.ventas} />
            </>
          )}

          {vista === 'productos' && canAccess('productos') && (
            <>
              <header className="main-header">
                <h1 className="main-title">Productos</h1>
              </header>
              <ProductosPage permisos={permisos.productos} />
            </>
          )}

          {vista === 'proveedores' && canAccess('proveedores') && (
            <>
              <header className="main-header">
                <h1 className="main-title">Proveedores</h1>
              </header>
              <ProveedoresPage permisos={permisos.proveedores} />
            </>
          )}

          {vista === 'usuarios' && canAccess('usuarios') && (
            <>
              <header className="main-header">
                <h1 className="main-title">Usuarios</h1>
              </header>
              <UsuariosPage permisos={permisos.usuarios} />
            </>
          )}

          {vista === 'roles' && canAccess('roles') && (
            <>
              <header className="main-header">
                <h1 className="main-title">Roles</h1>
              </header>
              <RolesPage permisos={permisos.roles} />
            </>
          )}

          {vista === 'historial' && canAccess('historial') && (
            <>
              <header className="main-header">
                <h1 className="main-title">Historial de ventas</h1>
              </header>
              <HistorialPage permisos={permisos.historial} />
            </>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
