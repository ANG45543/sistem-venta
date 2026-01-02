// src/VentasPage.jsx
import { useState, useEffect } from 'react'
import { supabase } from './supabaseClient'
import './VentasPage.css'

export function VentasPage() {
  const [codigo, setCodigo] = useState('')
  const [carrito, setCarrito] = useState([])
  const [loading, setLoading] = useState(false)
  const [mensaje, setMensaje] = useState('')
  const [total, setTotal] = useState(0)

  // Calcular el total cada vez que cambia el carrito
  useEffect(() => {
    const nuevoTotal = carrito.reduce((sum, p) => {
      const cantidad = Number(p.cantidad) || 0
      const precio = Number(p.precio_venta) || 0
      return sum + (cantidad * precio)
    }, 0)
    setTotal(nuevoTotal)
  }, [carrito])

  const buscarProducto = async () => {
    setMensaje('')
    if (!codigo.trim()) return
    
    setLoading(true)

    const { data, error } = await supabase
      .from('productos')
      .select('*')
      .eq('codigo_barras', codigo.trim())
      .single()

    setLoading(false)

    if (error || !data) {
      setMensaje('❌ Producto no encontrado')
      setCodigo('')
      return
    }

    if (data.stock_actual <= 0) {
      setMensaje(`⚠️ ${data.nombre} sin stock`)
      setCodigo('')
      return
    }

    const existe = carrito.find((p) => p.id === data.id)
    
    if (existe) {
      const nuevaCantidad = Number(existe.cantidad) + 1
      
      if (nuevaCantidad > data.stock_actual) {
        setMensaje(`⚠️ Stock máximo: ${data.stock_actual} unidades`)
        setCodigo('')
        return
      }
      
      setCarrito(carrito.map((p) =>
        p.id === data.id ? { ...p, cantidad: nuevaCantidad } : p
      ))
      setMensaje(`✓ ${data.nombre} (${nuevaCantidad})`)
    } else {
      setCarrito([...carrito, { ...data, cantidad: 1 }])
      setMensaje(`✓ ${data.nombre} agregado`)
    }

    setCodigo('')
  }

  const actualizarCantidad = (idProducto, nuevaCantidad) => {
    setCarrito(carrito.map((p) => {
      if (p.id !== idProducto) return p
      
      if (nuevaCantidad === '') return { ...p, cantidad: '' }
      
      const qty = Number(nuevaCantidad)
      if (isNaN(qty) || qty < 0) return p
      
      if (qty > p.stock_actual) {
        setMensaje(`⚠️ Stock máximo: ${p.stock_actual}`)
        return { ...p, cantidad: p.stock_actual }
      }
      
      setMensaje('')
      return { ...p, cantidad: qty }
    }))
  }

  const manejarBlurCantidad = (idProducto) => {
    setCarrito(carrito.map((p) => {
      if (p.id !== idProducto) return p
      const cantidad = Number(p.cantidad)
      if (p.cantidad === '' || isNaN(cantidad) || cantidad < 1) {
        return { ...p, cantidad: 1 }
      }
      return p
    }))
  }

  const eliminarProducto = (idProducto) => {
    setCarrito(carrito.filter((p) => p.id !== idProducto))
    setMensaje('🗑️ Producto eliminado')
  }

  const cancelarCompra = () => {
    setCarrito([])
    setCodigo('')
    setMensaje('❌ Compra cancelada y carrito limpiado')
  }

  const confirmarVenta = async () => {
    if (carrito.length === 0) {
      setMensaje('⚠️ Carrito vacío')
      return
    }

    const hayInvalidos = carrito.some(p => !p.cantidad || p.cantidad < 1)
    if (hayInvalidos) {
      setMensaje('⚠️ Cantidades inválidas')
      return
    }

    setLoading(true)
    setMensaje('🔍 Verificando stock...')

    // Validación final de stock
    for (const item of carrito) {
      const { data: productoActual } = await supabase
        .from('productos')
        .select('stock_actual, nombre')
        .eq('id', item.id)
        .single()

      if (!productoActual || productoActual.stock_actual < item.cantidad) {
        setMensaje(`⚠️ Stock insuficiente de ${productoActual?.nombre || 'producto'}`)
        setLoading(false)
        return
      }
    }

    setMensaje('💾 Guardando venta...')

    const { data: venta, error: ventaError } = await supabase
      .from('ventas')
      .insert([{ total: total }])
      .select()
      .single()

    if (ventaError) {
      setMensaje('❌ Error al crear venta')
      setLoading(false)
      return
    }

    const detalles = carrito.map((p) => ({
      id_venta: venta.id,
      id_producto: p.id,
      cantidad: Number(p.cantidad),
      precio_unitario: Number(p.precio_venta),
    }))

    await supabase.from('ventas_detalle').insert(detalles)

    // Actualizar stock
    for (const item of carrito) {
      await supabase
        .from('productos')
        .update({ stock_actual: item.stock_actual - Number(item.cantidad) })
        .eq('id', item.id)
    }

    setCarrito([])
    setCodigo('')
    setMensaje(`✅ Venta #${venta.id} - ${total.toFixed(2)}`)
    setLoading(false)
  }

  return (
    <div className="ventalove-container">
      <div className="ventalove-header-row">
        <input
          className="input"
          value={codigo}
          onChange={(e) => setCodigo(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && buscarProducto()}
          placeholder="Escanea o escribe el código de barras"
          autoFocus
          disabled={loading}
        />
        <button
          className="ventalove-btn-agregar"
          onClick={buscarProducto}
          disabled={loading || !codigo.trim()}
        >
          {loading ? 'Buscando...' : 'Agregar'}
        </button>
      </div>

      {mensaje && <div className="ventalove-msg">{mensaje}</div>}

      <div className="ventalove-table-wrapper">
        <table className="ventalove-table">
          <thead>
            <tr>
              <th>Producto</th>
              <th>Stock Disponible</th>
              <th>Cantidad</th>
              <th>Precio Unit.</th>
              <th>Total Parcial</th>
              <th>Acción</th>
            </tr>
          </thead>
          <tbody>
            {carrito.map((p) => {
              const cantidad = Number(p.cantidad) || 0
              const precio = Number(p.precio_venta) || 0
              const subtotal = cantidad * precio
              
              return (
                <tr key={p.id}>
                  <td>{p.nombre}</td>
                  <td>
                    <span style={{ 
                      color: p.stock_actual <= 5 ? '#ef4444' : p.stock_actual <= 10 ? '#f59e0b' : '#10b981',
                      fontWeight: 'bold'
                    }}>
                      {p.stock_actual} unid.
                    </span>
                  </td>
                  <td>
                    <input
                      type="number"
                      min="1"
                      max={p.stock_actual}
                      className="input ventalove-input-cantidad"
                      value={p.cantidad}
                      onChange={(e) => actualizarCantidad(p.id, e.target.value)}
                      onBlur={() => manejarBlurCantidad(p.id)}
                      onFocus={(e) => e.target.select()}
                      style={{ 
                        width: '80px', 
                        textAlign: 'center',
                        fontSize: '18px',
                        fontWeight: 'bold',
                        backgroundColor: '#1e293b',
                        color: '#fff',
                        border: '2px solid #10b981',
                        borderRadius: '6px',
                        padding: '8px'
                      }}
                    />
                  </td>
                  <td>${precio.toFixed(2)}</td>
                  <td style={{ fontWeight: 'bold', fontSize: '16px' }}>
                    ${subtotal.toFixed(2)}
                  </td>
                  <td>
                    <button
                      onClick={() => eliminarProducto(p.id)}
                      style={{
                        background: '#ef4444',
                        color: 'white',
                        border: 'none',
                        borderRadius: '4px',
                        padding: '6px 12px',
                        cursor: 'pointer',
                        fontSize: '13px'
                      }}
                    >
                      ✕ Quitar
                    </button>
                  </td>
                </tr>
              )
            })}
            {carrito.length === 0 && (
              <tr>
                <td colSpan={6} style={{ padding: 20, textAlign: 'center', color: '#6b7280' }}>
                  El carrito está vacío. Escanea un producto para comenzar.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="ventalove-footer-row">
        <div className="ventalove-total" style={{ fontSize: '24px', fontWeight: 'bold' }}>
          Total: ${total.toFixed(2)}
        </div>
        <div className="ventalove-actions">
          <button
            className="ventalove-btn-cancelar"
            type="button"
            onClick={cancelarCompra}
            disabled={carrito.length === 0 || loading}
          >
            Cancelar compra
          </button>
          <button
            className="ventalove-confirmar-btn"
            onClick={confirmarVenta}
            disabled={loading || carrito.length === 0}
          >
            {loading ? 'Procesando...' : 'Confirmar venta'}
          </button>
        </div>
      </div>
    </div>
  )
}