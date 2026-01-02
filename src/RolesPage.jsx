// src/RolesPage.jsx
import { useEffect, useState } from 'react';
import { supabase } from './supabaseClient';
import './RolesPage.css'

export function RolesPage() {
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  
  // Secciones principales del sistema
  const secciones = [
    'dashboard', 'ventas', 'productos', 'proveedores', 'usuarios', 'roles', 'historial'
  ];

  // Estructura inicial de permisos granulares
  const generarPermisosVacios = () => {
    const p = {};
    secciones.forEach(s => {
      p[s] = { ver: false, crear: false, editar: false, eliminar: false };
    });
    return p;
  };

  const [form, setForm] = useState({
    id: null,
    nombre: '',
    permisos: generarPermisosVacios(),
  });
  
  const [mensaje, setMensaje] = useState('');
  const [busqueda, setBusqueda] = useState('');

  const cargarRoles = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('roles')
      .select('*')
      .order('id', { ascending: true });

    if (error) {
      console.error(error);
      setMensaje('Error cargando roles');
    } else {
      setRoles(data);
      setMensaje('');
    }
    setLoading(false);
  };

  useEffect(() => {
    cargarRoles();
  }, []);

  const limpiarForm = () => {
    setForm({
      id: null,
      nombre: '',
      permisos: generarPermisosVacios(),
    });
  };

  const toggleForm = () => {
    if (showForm) {
      limpiarForm();
    }
    setShowForm(!showForm);
    setMensaje('');
  };

  const onChangeNombre = (e) => {
    setForm(prev => ({ ...prev, nombre: e.target.value }));
  };

  const onChangePermiso = (seccion, accion, valor) => {
    setForm(prev => {
      const nuevosPermisos = { ...prev.permisos };
      nuevosPermisos[seccion] = {
        ...nuevosPermisos[seccion],
        [accion]: valor
      };
      
      // Lógica automática: si marcas crear/editar/eliminar, se marca "ver" automáticamente
      if (valor && (accion === 'crear' || accion === 'editar' || accion === 'eliminar')) {
        nuevosPermisos[seccion].ver = true;
      }
      
      return { ...prev, permisos: nuevosPermisos };
    });
  };

  const seleccionarRol = (r) => {
    // Asegurar que los permisos tengan la estructura correcta incluso si vienen de la DB antiguos
    const permisosDB = r.permisos || {};
    const permisosCompletos = generarPermisosVacios();
    
    secciones.forEach(s => {
      if (typeof permisosDB[s] === 'object') {
        permisosCompletos[s] = { ...permisosCompletos[s], ...permisosDB[s] };
      } else if (typeof permisosDB[s] === 'boolean') {
        // Migración simple: si antes era boolean, lo ponemos en "ver"
        permisosCompletos[s].ver = permisosDB[s];
      }
    });

    setForm({
      id: r.id,
      nombre: r.nombre || '',
      permisos: permisosCompletos,
    });
    setShowForm(true);
  };

  const guardarRol = async (e) => {
    e.preventDefault();
    setMensaje('');

    const payload = {
      nombre: form.nombre,
      permisos: form.permisos,
    };

    let error;
    if (form.id === null) {
      ({ error } = await supabase.from('roles').insert([payload]));
    } else {
      ({ error } = await supabase
        .from('roles')
        .update(payload)
        .eq('id', form.id));
    }

    if (error) {
      console.error(error);
      setMensaje('Error al guardar el rol');
    } else {
      limpiarForm();
      setShowForm(false);
      await cargarRoles();
      setMensaje('Rol guardado correctamente');
      setTimeout(() => setMensaje(''), 3000);
    }
  };

  const eliminarRol = async (id) => {
    if (!window.confirm('¿Eliminar este rol?')) return;
    setMensaje('');
    const { error } = await supabase.from('roles').delete().eq('id', id);
    if (error) {
      console.error(error);
      setMensaje('Error eliminando rol');
    } else {
      if (form.id === id) {
        limpiarForm();
        setShowForm(false);
      }
      await cargarRoles();
      setMensaje('Rol eliminado');
      setTimeout(() => setMensaje(''), 3000);
    }
  };

  const rolesFiltrados = roles.filter((r) => {
    if (!busqueda) return true;
    const term = busqueda.toLowerCase();
    return r.nombre?.toLowerCase().includes(term);
  });

  return (
    <div className="roles-root">
      <div className="roles-header">
        <h2 className="section-title">Roles y Permisos Granulares</h2>
        <button className="btn btn-primary" onClick={toggleForm}>
          Nuevo Rol
        </button>
      </div>

      {mensaje && <div className="ventas-msg">{mensaje}</div>}

      <div className="roles-layout">
        <div className="roles-list">
          <div className="roles-list-header">
            <input
              type="text"
              placeholder="Buscar por nombre"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="input"
              style={{ width: '100%', maxWidth: 320 }}
            />
          </div>

          {loading ? (
            <p>Cargando roles...</p>
          ) : (
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Nombre</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {rolesFiltrados.map((r) => (
                    <tr key={r.id}>
                      <td>{r.id}</td>
                      <td>{r.nombre}</td>
                      <td>
                        <button className="btn btn-sm" onClick={() => seleccionarRol(r)}>
                          Editar
                        </button>
                        <button
                          className="btn btn-sm btn-danger"
                          onClick={() => eliminarRol(r.id)}
                          style={{ marginLeft: 6 }}
                        >
                          Eliminar
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Modal del Formulario */}
      {showForm && (
        <div className="modal-overlay" onClick={toggleForm}>
          <div className="modal-content granular-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="section-title">
                {form.id === null ? 'Nuevo rol' : `Editar rol #${form.id}`}
              </h2>
              <button className="close-btn" onClick={toggleForm}>&times;</button>
            </div>

            <form onSubmit={guardarRol} className="roles-form-grid">
              <label className="form-field">
                <span>Nombre del Rol</span>
                <input
                  type="text"
                  name="nombre"
                  value={form.nombre}
                  onChange={onChangeNombre}
                  className="input"
                  placeholder="Ej: Administrador de Ventas"
                  required
                />
              </label>

              <div className="form-field">
                <span>Configuración de Permisos</span>
                <div className="permisos-container">
                  {secciones.map((seccion) => (
                    <div key={seccion} className="seccion-permiso-card">
                      <div className="seccion-header">
                        {seccion.charAt(0).toUpperCase() + seccion.slice(1)}
                      </div>
                      <div className="acciones-grid">
                        {['ver', 'crear', 'editar', 'eliminar'].map((accion) => (
                          <label key={accion} className="permiso-checkbox-label">
                            <input
                              type="checkbox"
                              checked={form.permisos[seccion][accion]}
                              onChange={(e) => onChangePermiso(seccion, accion, e.target.checked)}
                            />
                            {accion.charAt(0).toUpperCase() + accion.slice(1)}
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="form-buttons">
                <button type="submit" className="btn btn-primary">
                  Guardar Rol
                </button>
                <button type="button" className="btn btn-secondary" onClick={limpiarForm}>
                  Limpiar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
