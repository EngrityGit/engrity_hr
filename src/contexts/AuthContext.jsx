import { createContext, useContext, useState, useEffect } from 'react'
import { db, isConfigured } from '../lib/db'
import { localAuthApi } from '../lib/localStore'

const AuthContext = createContext(null)

export const ROLES = {
  admin: { label:'Admin', color:'#dc2626', permissions:['read','write','delete','export','admin','screen','bulk'] },
  manager: { label:'Manager', color:'#d97706', permissions:['read','write','export','screen','bulk'] },
  recruiter: { label:'Recruiter', color:'#0071fe', permissions:['read','write','screen'] },
  viewer: { label:'Viewer', color:'#16a34a', permissions:['read'] },
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    try {
      const s = localStorage.getItem('hrm_session_v3')
      if (s) setCurrentUser(JSON.parse(s))
    } catch {}
    setLoading(false)
  }, [])

  const login = (email, password) => {
    // Always use local auth (we manage our own user table)
    const user = localAuthApi.login(email, password)
    if (!user) return { success: false, error: 'Invalid email or password' }
    const session = { ...user }
    delete session.password
    session.loginAt = new Date().toISOString()
    setCurrentUser(session)
    localStorage.setItem('hrm_session_v3', JSON.stringify(session))
    return { success: true }
  }

  const logout = () => {
    setCurrentUser(null)
    localStorage.removeItem('hrm_session_v3')
  }

  const can = (p) => !!(currentUser && ROLES[currentUser.role]?.permissions.includes(p))

  return (
    <AuthContext.Provider value={{ currentUser, loading, login, logout, can, ROLES }}>
      {!loading && children}
    </AuthContext.Provider>
  )
}
export function useAuth() { return useContext(AuthContext) }
