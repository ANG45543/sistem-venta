// src/LoginPage.jsx
import { useState } from 'react'
import { supabase } from './supabaseClient'
import './LoginPage.css'

export function LoginPage({ onLogin }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const { data, error: dbError } = await supabase
        .from('usuarios')
        .select('*')
        .eq('email', email)
        .eq('contrasena', password)
        .maybeSingle()

      if (dbError) throw dbError

      if (!data) {
        setError('Email o contraseña incorrectos')
        return
      }

      onLogin(data)
    } catch (err) {
      console.error(err)
      setError(err.message || 'Error al iniciar sesión')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-root">
      <form onSubmit={handleSubmit} className="login-form">
        <h2 className="section-title">Iniciar sesión</h2>

        <label className="form-field">
          <span>Email</span>
          <input
            className="input"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </label>

        <label className="form-field">
          <span>Contraseña</span>
          <input
            className="input"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>

        {error && <div className="ventas-msg">{error}</div>}

        <button className="btn" type="submit" disabled={loading}>
          {loading ? 'Entrando...' : 'Entrar'}
        </button>
      </form>
    </div>
  )
}
