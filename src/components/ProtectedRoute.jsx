import { Navigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

export default function ProtectedRoute({ children, roles }) {
  const { currentUser } = useAuth()
  if (!currentUser) return <Navigate to="/login" replace />
  if (roles && !roles.includes(currentUser.role)) {
    return (
      <div style={{padding:'80px',textAlign:'center'}}>
        <div style={{fontSize:'48px',marginBottom:'16px'}}>🔒</div>
        <h2 style={{color:'var(--text)',marginBottom:'8px',fontSize:'20px',fontWeight:'800'}}>Access Denied</h2>
        <p style={{color:'var(--text3)',fontSize:'14px'}}>You don't have permission to access this page.</p>
      </div>
    )
  }
  return children
}
