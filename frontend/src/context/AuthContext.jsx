import React, { createContext, useContext, useState } from 'react'
import { registerUser, loginUser } from '../services/userService.js'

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

  /** Sign up a new account. Throws on validation/duplicate errors. */
  function register(fields) {
    const newUser = registerUser(fields)
    localStorage.setItem('kr_user', JSON.stringify(newUser))
    setUser(newUser)
    return newUser
  }

  /** Sign in with email + password. Throws on bad credentials. */
  function login(email, password) {
    const loggedIn = loginUser(email, password)
    localStorage.setItem('kr_user', JSON.stringify(loggedIn))
    setUser(loggedIn)
    return loggedIn
  }

  function logout() {
    localStorage.removeItem('kr_user')
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, register, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
