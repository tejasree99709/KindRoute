import React, { createContext, useContext, useState, useEffect } from 'react'
import { USERS } from '../data/mockData.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem('kr_user')
      return stored ? JSON.parse(stored) : null
    } catch {
      return null
    }
  })

  function login(role) {
    const u = USERS[role]
    if (!u) throw new Error('Invalid role')
    localStorage.setItem('kr_user', JSON.stringify(u))
    setUser(u)
  }

  function logout() {
    localStorage.removeItem('kr_user')
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
