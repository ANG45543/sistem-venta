// src/UsuariosPage.jsx
import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'
import './UsuariosPage.css'

export function UsuariosPage() {
  const [usuarios, setUsuarios] = useState([])
  const [roles, setRoles] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false) 
  const [form, setForm] = useState({
    id: null,
    nombre: '',
    email: '',
    rol: '',
    contrasena: '',
    permisosRol: {} // Aquí recibiremos el objeto granular { productos: { ver: true, ... }, ... }
  })
  const [mensaje, setMensaje] = useState('')
  const [busqueda, setBusqueda] = useState('')

  const cargarUsuarios = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('usuarios')
      .select('*')
      .order('nombre', { ascending: true })

    if (error) {
      console.error(error)
      setMensaje(`Error cargando usuarios: ${error.message}`)
    } else {
      setUsuarios(data || [])
    }
    setLoading(false)
  }

  const cargarRoles = async () => {
    const { data, error } = await supabase
      .from('roles')
      .select('*')
      .order('nombre', { ascending: true })

    if (error) {
      console.error(error)
    } else {
      setRoles(data || [])
    }
  }

  useEffect(() => {
    cargarUsuarios()
    cargarRoles()
  }, [])

  const limpiarForm = () => {
    setForm({
      id: null,
      nombre: '',
      email: '',
      rol: '',
      contrasena: '',
      permisosRol: {}
    })
  }

  const toggleForm = () => {
    if (showForm) {
      limpiarForm()
    }
    setShowForm(!showForm)
    setMensaje('')
  }

  const onChangeForm = (e) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const seleccionarUsuario = (u) => {
    const rolSeleccionado = roles.find(r => r.nombre === u.rol)
    setForm({
      id: u.id,
      nombre: u.nombre || '',
      email: u.email || '',
      rol: u.rol || '',
      contrasena: '',
      permisosRol: rolSeleccionado?.permisos || {}
    })
    setShowForm(true)
  }

  const seleccionarRol = (e) => {
    const rolId = e.target.value
    const rol = roles.find(r => String(r.id) === rolId)
    if (rol) {
      setForm((prev) => ({
        ...prev,
        rol: rol.nombre,
        permisosRol: rol.permisos || {}
      }))
    } else {
      setForm((prev) => ({
        ...prev,
        rol: '',
        permisosRol: {}
      }))
    }
  }

  const guardarUsuario = async (e) => {
    e.preventDefault()
    setMensaje('')

    if (!form.rol) {
      setMensaje('Por favor, selecciona un rol.')
      return
    }

    const payload = {
      nombre: form.nombre,
      email: form.email,
      rol: form.rol,
      contrasena: form.contrasena
    }

    let error
    if (form.id === null) {
      ;({ error } = await supabase.from('usuarios').insert([payload]))
    } else {
      ;({ error } = await supabase
        .from('usuarios')
        .update(payload)
        .eq('id', form.id))
    }

    if (error) {
      setMensaje(`Error: ${error.message}`)
    } else {
      limpiarForm()
      setShowForm(false)
      await cargarUsuarios()
      setMensaje('Usuario guardado correctamente')
      setTimeout(() => setMensaje(''), 3000)
    }
  }

  const eliminarUsuario = async (id) => {
    if (!window.confirm('¿Eliminar este usuario?')) return
    const { error } = await supabase.from('usuarios').delete().eq('id', id)
    if (error) {
      setMensaje(`Error: ${error.message}`)
    } else {
      if (form.id === id) {
        limpiarForm()
        setShowForm(false)
      }
      await cargarUsuarios()
      setMensaje('Usuario eliminado')
      setTimeout(() => setMensaje(''), 3000)
    }
  }

  const usuariosFiltrados = usuarios.filter((u) => {
    if (!busqueda) return true
    const term = busqueda.toLowerCase()
    return (
      u.nombre?.toLowerCase().includes(term) ||
      u.email?.toLowerCase().includes(term)
    )
  })

  const valorSelectRol = roles.find(r => r.nombre === form.rol)?.id ? String(roles.find(r => r.nombre === form.rol).id) : ''

  // Función para renderizar los permisos granulares de forma bonita y compacta
  const renderPermisosResumen = () => {
    const entries = Object.entries(form.permisosRol);
    if (entries.length === 0) return <span style={{ fontSize: 12, opacity: 0.7 }}>Selecciona un rol para ver sus permisos.</span>;

    return (
      <div className="permisos-resumen-grid">
        {entries.map(([seccion, acciones]) => {
          // Solo mostrar secciones que tengan al menos un permiso activo
          const accionesActivas = Object.entries(acciones)
            .filter(([_, valor]) => valor === true)
            .map(([accion, _]) => accion);

          if (accionesActivas.length === 0) return null;

          return (
            <div key={seccion} className="permiso-resumen-item">
              <strong style={{ color: '#a78bfa', textTransform: 'capitalize' }}>{seccion}: </strong>
              <span style={{ fontSize: '0.8rem', opacity: 0.9 }}>
                {accionesActivas.join(', ')}
              </span>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="usuarios-root">
      <div className="usuarios-header">
        <h2 className="section-title">Usuarios</h2>
        <button className="btn btn-primary" onClick={toggleForm}>
          Nuevo Usuario
        </button>
      </div>

      {mensaje && <div className="ventas-msg">{mensaje}</div>}

      <div className="usuarios-layout">
        <div className="usuarios-list">
          <div className="usuarios-list-header">
            <input
              className="input"
              placeholder="Buscar por nombre o email"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              style={{ width: '100%', maxWidth: 320 }}
            />
          </div>

          {loading ? (
            <p>Cargando usuarios...</p>
          ) : (
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Nombre</th>
                    <th>Email</th>
                    <th>Rol</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {usuariosFiltrados.map((u) => (
                    <tr key={u.id}>
                      <td>{u.id}</td>
                      <td>{u.nombre}</td>
                      <td>{u.email}</td>
                      <td>{u.rol}</td>
                      <td>
                        <button className="btn btn-sm" onClick={() => seleccionarUsuario(u)}>
                          Editar
                        </button>
                        <button
                          className="btn btn-sm btn-danger"
                          onClick={() => eliminarUsuario(u.id)}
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
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="section-title">
                {form.id === null ? 'Nuevo usuario' : `Editar usuario #${form.id}`}
              </h2>
              <button className="close-btn" onClick={toggleForm}>&times;</button>
            </div>

            <form onSubmit={guardarUsuario} className="productos-form-grid">
              <label className="form-field">
                <span>Nombre</span>
                <input className="input" name="nombre" value={form.nombre} onChange={onChangeForm} required />
              </label>

              <label className="form-field">
                <span>Email</span>
                <input className="input" name="email" type="email" value={form.email} onChange={onChangeForm} required />
              </label>

              <label className="form-field">
                <span>Rol</span>
                <select className="input" name="rol" value={valorSelectRol} onChange={seleccionarRol} required>
                  <option value="">Seleccionar rol</option>
                  {roles.map((rol) => (
                    <option key={rol.id} value={String(rol.id)}>{rol.nombre}</option>
                  ))}
                </select>
              </label>

              <label className="form-field">
                <span>Contraseña</span>
                <input
                  className="input"
                  name="contrasena"
                  type="password"
                  value={form.contrasena}
                  onChange={onChangeForm}
                  required={!form.id}
                />
              </label>

              <div className="form-field">
                <span>Permisos del rol (Solo lectura)</span>
                <div className="permisos-resumen-container">
                  {renderPermisosResumen()}
                </div>
              </div>

              <div className="form-buttons">
                <button className="btn btn-primary" type="submit">Guardar</button>
                <button className="btn btn-secondary" type="button" onClick={limpiarForm}>Limpiar</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
