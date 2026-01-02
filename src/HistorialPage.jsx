import { useState } from 'react'
import DatePicker from 'react-datepicker'
import 'react-datepicker/dist/react-datepicker.css'
import { supabase } from './supabaseClient'
import './HistorialPage.css'

export function HistorialPage() {
  const [ventas, setVentas] = useState([])
  const [ventaSeleccionada, setVentaSeleccionada] = useState(null)
  const [detalles, setDetalles] = useState([])
  const [loadingVentas, setLoadingVentas] = useState(false)
  const [loadingDetalles, setLoadingDetalles] = useState(false)

  const [fechaDia, setFechaDia] = useState(null)
  const [fechaDesde, setFechaDesde] = useState(null)
  const [fechaHasta, setFechaHasta] = useState(null)

  const [totalVentas, setTotalVentas] = useState(0)
  const [cantidadVentas, setCantidadVentas] = useState(0)

  const calcularVentas = async () => {
    setLoadingVentas(true)
    setVentas([])
    setTotalVentas(0)
    setCantidadVentas(0)
    setVentaSeleccionada(null)

    let query = supabase
      .from('ventas')
      .select('id, fecha, total')
      .order('fecha', { ascending: false })

    if (fechaDia) {
      const inicio = new Date(fechaDia)
      inicio.setHours(0, 0, 0, 0)
      const fin = new Date(fechaDia)
      fin.setHours(23, 59, 59, 999)

      query = query
        .gte('fecha', inicio.toISOString())
        .lte('fecha', fin.toISOString())
    } else if (fechaDesde && fechaHasta) {
      const inicio = new Date(fechaDesde)
      inicio.setHours(0, 0, 0, 0)
      const fin = new Date(fechaHasta)
      fin.setHours(23, 59, 59, 999)

      query = query
        .gte('fecha', inicio.toISOString())
        .lte('fecha', fin.toISOString())
    }

    const { data } = await query
    const ventasData = data || []

    setVentas(ventasData)
    setCantidadVentas(ventasData.length)
    setTotalVentas(
      ventasData.reduce((acc, v) => acc + Number(v.total), 0)
    )

    setLoadingVentas(false)
  }

  const cargarDetalles = async (venta) => {
    setVentaSeleccionada(venta)
    setLoadingDetalles(true)

    const { data } = await supabase
      .from('ventas_detalle')
      .select(`
        id,
        cantidad,
        precio_unitario,
        subtotal,
        productos ( nombre )
      `)
      .eq('id_venta', venta.id)

    setDetalles(data || [])
    setLoadingDetalles(false)
  }

  const limpiarFiltros = () => {
    setFechaDia(null)
    setFechaDesde(null)
    setFechaHasta(null)
    setVentas([])
    setTotalVentas(0)
    setCantidadVentas(0)
    setVentaSeleccionada(null)
  }

  return (
    <div className="historial-root">
      <h1 className="page-title">Historial de ventas</h1>

      <div className="historial-layout">
        {/* ================== IZQUIERDA ================== */}
        <div className="historial-ventas-epic">
          <h2 className="section-title">Filtros</h2>

          <div className="filters-box">
            <div>
              <label>Ventas del día</label>
              <DatePicker
                selected={fechaDia}
                onChange={(d) => {
                  setFechaDia(d)
                  setFechaDesde(null)
                  setFechaHasta(null)
                }}
                placeholderText="Seleccionar día"
                className="input"
              />
            </div>

            <div>
              <label>Desde</label>
              <DatePicker
                selected={fechaDesde}
                onChange={(d) => {
                  setFechaDesde(d)
                  setFechaDia(null)
                }}
                placeholderText="Desde"
                className="input"
              />
            </div>

            <div>
              <label>Hasta</label>
              <DatePicker
                selected={fechaHasta}
                onChange={(d) => {
                  setFechaHasta(d)
                  setFechaDia(null)
                }}
                minDate={fechaDesde}
                placeholderText="Hasta"
                className="input"
              />
            </div>
          </div>

          {/* BOTONES */}
          <div className="filters-actions">
            <button className="btn-primary" onClick={calcularVentas}>
              Calcular ventas
            </button>
            <button className="btn-secondary" onClick={limpiarFiltros}>
              Limpiar
            </button>
          </div>

          {/* RESUMEN */}
          <div className="summary-card">
            <div>
              <span>Total vendido</span>
              <strong>${totalVentas.toFixed(2)}</strong>
            </div>
            <div>
              <span>Ventas realizadas</span>
              <strong>{cantidadVentas}</strong>
            </div>
          </div>

          {/* TABLA */}
          <div className="table-wrapper">
            {loadingVentas ? (
              <p>Cargando ventas...</p>
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Fecha</th>
                    <th>Total</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {ventas.map((v) => (
                    <tr key={v.id}>
                      <td>{v.id}</td>
                      <td>{new Date(v.fecha).toLocaleString()}</td>
                      <td>${v.total}</td>
                      <td>
                        <button
                          className="btn-sm"
                          onClick={() => cargarDetalles(v)}
                        >
                          Ver ticket
                        </button>
                      </td>
                    </tr>
                  ))}
                  {ventas.length === 0 && (
                    <tr>
                      <td colSpan="4">No hay ventas</td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* ================== DERECHA ================== */}
        <div className="historial-ticket">
          <h2 className="section-title">Ticket</h2>

          {!ventaSeleccionada ? (
            <p>Selecciona una venta</p>
          ) : loadingDetalles ? (
            <p>Cargando ticket...</p>
          ) : (
            <div className="ticket-box">
              <div className="ticket-header">
                Ticket #{ventaSeleccionada.id}
              </div>

              <table className="table">
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th>Cant.</th>
                    <th>Precio</th>
                    <th>Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {detalles.map((d) => (
                    <tr key={d.id}>
                      <td>{d.productos?.nombre}</td>
                      <td>{d.cantidad}</td>
                      <td>${d.precio_unitario}</td>
                      <td>${d.subtotal}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="ticket-footer">
                Total: ${ventaSeleccionada.total}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
