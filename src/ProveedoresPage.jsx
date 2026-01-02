// src/ProveedoresPage.jsx
import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'
import './ProveedoresPage.css'

export function ProveedoresPage() {
  const [proveedores, setProveedores] = useState([])
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState({
    id: null,
    nombre: '',
    telefono: '',
    email: '',
    direccion: '',
  })
  const [mensaje, setMensaje] = useState('')
  const [busqueda, setBusqueda] = useState('')

  const cargarProveedores = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('proveedores')
      .select('*')
      .order('id', { ascending: true })

    if (error) {
      console.error(error)
      setMensaje('Error cargando proveedores')
    } else {
      setProveedores(data)
      setMensaje('')
    }
    setLoading(false)
  }

  useEffect(() => {
    cargarProveedores()
  }, [])

  const limpiarForm = () => {
    setForm({
      id: null,
      nombre: '',
      telefono: '',
      email: '',
      direccion: '',
    })
  }

  const onChangeForm = (e) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const seleccionarProveedor = (p) => {
    setForm({
      id: p.id,
      nombre: p.nombre || '',
      telefono: p.telefono || '',
      email: p.email || '',
      direccion: p.direccion || '',
    })
  }

  const guardarProveedor = async (e) => {
    e.preventDefault()
    setMensaje('')

    const payload = {
      nombre: form.nombre,
      telefono: form.telefono,
      email: form.email,
      direccion: form.direccion,
    }

    if (form.id === null) {
      const { error } = await supabase
        .from('proveedores')
        .insert([payload])

      if (error) {
        console.error(error)
        setMensaje('Error creando proveedor')
        return
      }
    } else {
      const { error } = await supabase
        .from('proveedores')
        .update(payload)
        .eq('id', form.id)

      if (error) {
        console.error(error)
        setMensaje('Error actualizando proveedor')
        return
      }
    }

    limpiarForm()
    await cargarProveedores()
    setMensaje('Proveedor guardado correctamente')
  }

  const eliminarProveedor = async (id) => {
    if (
      !window.confirm(
        '¿Eliminar este proveedor? (los productos que lo usen seguirán existiendo)'
      )
    )
      return
    setMensaje('')

    const { error } = await supabase
      .from('proveedores')
      .delete()
      .eq('id', id)

    if (error) {
      console.error(error)
      setMensaje('Error eliminando proveedor')
      return
    }

    if (form.id === id) {
      limpiarForm()
    }

    await cargarProveedores()
    setMensaje('Proveedor eliminado')
  }

  const proveedoresFiltrados = proveedores.filter((p) => {
    if (!busqueda) return true
    const term = busqueda.toLowerCase()
    return (
      p.nombre?.toLowerCase().includes(term) ||
      p.email?.toLowerCase().includes(term)
    )
  })

  return (
    <div className="provaiders-zcontroler-root">
      <div className="provaiders-zcontroler-layout">
        {/* Lista + buscador */}
        <div className="provaiders-zcontroler-list">
          <h2 className="section-title">Proveedores</h2>

          <div style={{ marginBottom: 10 }}>
            <input
              className="input"
              placeholder="Buscar por nombre o email"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              style={{ width: '100%', maxWidth: 320 }}
            />
          </div>

          {loading ? (
            <p>Cargando proveedores...</p>
          ) : (
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Nombre</th>
                    <th>Teléfono</th>
                    <th>Email</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {proveedoresFiltrados.map((p) => (
                    <tr key={p.id}>
                      <td>{p.id}</td>
                      <td>{p.nombre}</td>
                      <td>{p.telefono}</td>
                      <td>{p.email}</td>
                      <td>
                        <button
                          className="btn btn-sm"
                          onClick={() => seleccionarProveedor(p)}
                        >
                          Editar
                        </button>
                        <button
                          className="btn btn-sm btn-danger"
                          onClick={() => eliminarProveedor(p.id)}
                          style={{ marginLeft: 6 }}
                        >
                          Eliminar
                        </button>
                      </td>
                    </tr>
                  ))}
                  {proveedoresFiltrados.length === 0 && (
                    <tr>
                      <td colSpan={5} style={{ padding: 12 }}>
                        No se encontraron proveedores para “{busqueda}”.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {mensaje && (
            <div className="ventas-msg" style={{ marginTop: 10 }}>
              {mensaje}
            </div>
          )}
        </div>

        {/* Formulario alineado y contenido */}
        <div className="provaiders-zcontroler-form">
          <h2 className="section-title">
            {form.id === null
              ? 'Nuevo proveedor'
              : `Editar proveedor #${form.id}`}
          </h2>

          <form
            onSubmit={guardarProveedor}
            className="provaiders-zcontroler-form-inner"
          >
            <div className="provaiders-zcontroler-row">
              <span className="provaiders-zcontroler-label">Nombre</span>
              <input
                className="input provaiders-zcontroler-control"
                name="nombre"
                value={form.nombre}
                onChange={onChangeForm}
                required
              />
            </div>

            <div className="provaiders-zcontroler-row">
              <span className="provaiders-zcontroler-label">Teléfono</span>
              <input
                className="input provaiders-zcontroler-control"
                name="telefono"
                value={form.telefono}
                onChange={onChangeForm}
              />
            </div>

            <div className="provaiders-zcontroler-row">
              <span className="provaiders-zcontroler-label">Email</span>
              <input
                className="input provaiders-zcontroler-control"
                name="email"
                type="email"
                value={form.email}
                onChange={onChangeForm}
              />
            </div>

            <div className="provaiders-zcontroler-row">
              <span className="provaiders-zcontroler-label">Dirección</span>
              <input
                className="input provaiders-zcontroler-control"
                name="direccion"
                value={form.direccion}
                onChange={onChangeForm}
              />
            </div>

            <div className="provaiders-zcontroler-buttons">
              <button className="btn" type="button" onClick={limpiarForm}>
                Limpiar
              </button>
              <button className="btn btn-primary" type="submit">
                Guardar
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
