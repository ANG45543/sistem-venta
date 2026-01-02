// src/ProductosPage.jsx
import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'
import './ProductosPage.css'

export function ProductosPage({ permisos }) {
  const [productos, setProductos] = useState([])
  const [proveedores, setProveedores] = useState([])
  const [loading, setLoading] = useState(true)
  const [mostrarModal, setMostrarModal] = useState(false)
  const [form, setForm] = useState({
    id: null,
    codigo_barras: '',
    nombre: '',
    descripcion: '',
    precio_compra: '',
    precio_venta: '',
    stock_actual: '',
    id_proveedor: null,
  })
  const [mensaje, setMensaje] = useState('')
  const [busqueda, setBusqueda] = useState('')

  // Lógica de permisos: Si permisos es true (admin antiguo) o tiene el permiso granular específico
  const puedeCrear = permisos === true || permisos?.crear === true;
  const puedeEditar = permisos === true || permisos?.editar === true;
  const puedeEliminar = permisos === true || permisos?.eliminar === true;

  const cargarProductos = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('productos')
      .select('*, proveedores(nombre)')
      .order('id', { ascending: true })

    if (error) {
      console.error(error)
      setMensaje('Error cargando productos')
    } else {
      setProductos(data)
      setMensaje('')
    }
    setLoading(false)
  }

  const cargarProveedores = async () => {
    const { data, error } = await supabase
      .from('proveedores')
      .select('id, nombre')
      .order('nombre', { ascending: true })

    if (!error) setProveedores(data)
  }

  useEffect(() => {
    cargarProductos()
    cargarProveedores()
  }, [])

  const limpiarForm = () => {
    setForm({
      id: null,
      codigo_barras: '',
      nombre: '',
      descripcion: '',
      precio_compra: '',
      precio_venta: '',
      stock_actual: '',
      id_proveedor: null,
    })
  }

  const onChangeForm = (e) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const abrirModalNuevo = () => {
    limpiarForm()
    setMostrarModal(true)
  }

  const seleccionarProducto = (p) => {
    setForm({
      id: p.id,
      codigo_barras: p.codigo_barras || '',
      nombre: p.nombre || '',
      descripcion: p.descripcion || '',
      precio_compra: p.precio_compra ?? '',
      precio_venta: p.precio_venta ?? '',
      stock_actual: p.stock_actual ?? '',
      id_proveedor: p.id_proveedor || null,
    })
    setMostrarModal(true)
  }

  const cerrarModal = () => {
    setMostrarModal(false)
    limpiarForm()
  }

  const guardarProducto = async (e) => {
    e.preventDefault()
    setMensaje('')

    const payload = {
      codigo_barras: form.codigo_barras,
      nombre: form.nombre,
      descripcion: form.descripcion,
      precio_compra: Number(form.precio_compra || 0),
      precio_venta: Number(form.precio_venta || 0),
      stock_actual: Number(form.stock_actual || 0),
      id_proveedor: form.id_proveedor,
    }

    let error;
    if (form.id === null) {
      ({ error } = await supabase.from('productos').insert([payload]))
    } else {
      ({ error } = await supabase.from('productos').update(payload).eq('id', form.id))
    }

    if (error) {
      setMensaje('Error al guardar el producto')
    } else {
      await cargarProductos()
      setMensaje('Producto guardado correctamente')
      cerrarModal()
      setTimeout(() => setMensaje(''), 3000)
    }
  }

  const eliminarProducto = async (id) => {
    if (!window.confirm('¿Eliminar este producto?')) return
    const { error } = await supabase.from('productos').delete().eq('id', id)
    if (error) {
      setMensaje('Error al eliminar')
    } else {
      if (form.id === id) limpiarForm()
      await cargarProductos()
      setMensaje('Producto eliminado')
      setTimeout(() => setMensaje(''), 3000)
    }
  }

  const productosFiltrados = productos.filter((p) => {
    if (!busqueda) return true
    const term = busqueda.toLowerCase()
    return (
      p.nombre?.toLowerCase().includes(term) ||
      p.codigo_barras?.toLowerCase().includes(term)
    )
  })

  return (
    <div className="productos-page">
      <div className="productos-container">
        <div className="tabla-header">
          <h2>Lista de Productos</h2>
          <div className="header-actions">
            <input
              className="input search-input"
              placeholder="🔍 Buscar por nombre o código"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
            {/* CORRECCIÓN: Si es admin (true) o tiene permiso granular, mostrar botón */}
            {puedeCrear && (
              <button className="btn btn-primary" onClick={abrirModalNuevo}>
                ✨ Nuevo Producto
              </button>
            )}
          </div>
        </div>

        {mensaje && <div className="mensaje-success">{mensaje}</div>}

        {loading ? (
          <p className="loading-text">Cargando productos...</p>
        ) : (
          <div className="tabla-scroll-container">
            <table className="productos-tabla">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nombre</th>
                  <th>Código</th>
                  <th>Precio</th>
                  <th>Stock</th>
                  <th>Proveedor</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {productosFiltrados.map((p) => (
                  <tr key={p.id}>
                    <td>{p.id}</td>
                    <td>{p.nombre}</td>
                    <td>{p.codigo_barras}</td>
                    <td>${Number(p.precio_venta).toFixed(2)}</td>
                    <td>{p.stock_actual}</td>
                    <td>{p.proveedores?.nombre || '—'}</td>
                    <td>
                      <div className="acciones-btns">
                        {/* CORRECCIÓN: Validación para Editar */}
                        {puedeEditar && (
                          <button
                            className="btn-accion btn-editar"
                            onClick={() => seleccionarProducto(p)}
                          >
                            Editar
                          </button>
                        )}
                        {/* CORRECCIÓN: Validación para Eliminar */}
                        {puedeEliminar && (
                          <button
                            className="btn-accion btn-eliminar"
                            onClick={() => eliminarProducto(p.id)}
                          >
                            Eliminar
                          </button>
                        )}
                        {!puedeEditar && !puedeEliminar && (
                          <span style={{ fontSize: '0.8rem', opacity: 0.5 }}>Sin acciones</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL */}
      {mostrarModal && (
        <div className="modal-overlay" onClick={cerrarModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{form.id ? `Editar producto #${form.id}` : 'Nuevo producto'}</h2>
              <button className="modal-close" onClick={cerrarModal}>
                ×
              </button>
            </div>

            <form onSubmit={guardarProducto} className="productos-form">
              <div className="form-field">
                <label>Código</label>
                <input
                  className="input"
                  name="codigo_barras"
                  value={form.codigo_barras}
                  onChange={onChangeForm}
                  required
                />
              </div>

              <div className="form-field">
                <label>Nombre</label>
                <input
                  className="input"
                  name="nombre"
                  value={form.nombre}
                  onChange={onChangeForm}
                  required
                />
              </div>

              <div className="form-field">
                <label>Descripción</label>
                <input
                  className="input"
                  name="descripcion"
                  value={form.descripcion}
                  onChange={onChangeForm}
                />
              </div>

              <div className="form-field">
                <label>Precio compra</label>
                <input
                  className="input"
                  type="number"
                  step="0.01"
                  name="precio_compra"
                  value={form.precio_compra}
                  onChange={onChangeForm}
                />
              </div>

              <div className="form-field">
                <label>Precio venta</label>
                <input
                  className="input"
                  type="number"
                  step="0.01"
                  name="precio_venta"
                  value={form.precio_venta}
                  onChange={onChangeForm}
                  required
                />
              </div>

              <div className="form-field">
                <label>Stock</label>
                <input
                  className="input"
                  type="number"
                  name="stock_actual"
                  value={form.stock_actual}
                  onChange={onChangeForm}
                  required
                />
              </div>

              <div className="form-field">
                <label>Proveedor</label>
                <select
                  className="input"
                  name="id_proveedor"
                  value={form.id_proveedor || ''}
                  onChange={onChangeForm}
                  required
                >
                  <option value="">Seleccionar</option>
                  {proveedores.map((prov) => (
                    <option key={prov.id} value={prov.id}>
                      {prov.nombre}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-buttons">
                <button className="btn btn-secondary" type="button" onClick={cerrarModal}>
                  Cancelar
                </button>
                <button className="btn btn-primary" type="submit">
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
