import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthContext'
import { DataProvider } from './contexts/DataContext'
import { AuditProvider } from './contexts/AuditContext'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Candidates from './pages/Candidates'
import CandidateDetail from './pages/CandidateDetail'
import TechnicalScreening from './pages/TechnicalScreening'
import AISearch from './pages/AISearch'
import QueryBuilder from './pages/QueryBuilder'
import AdminPanel from './pages/AdminPanel'
import AuditLog from './pages/AuditLog'
import Layout from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'

export default function App() {
  return (
    <AuthProvider>
      <DataProvider>
        <AuditProvider>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="dashboard" element={<Dashboard />} />
              <Route path="candidates" element={<Candidates />} />
              <Route path="candidates/:id" element={<CandidateDetail />} />
              <Route path="screening" element={<TechnicalScreening />} />
              <Route path="screening/:id" element={<TechnicalScreening />} />
              <Route path="ai-search" element={<ProtectedRoute roles={['admin','manager','recruiter']}><AISearch /></ProtectedRoute>} />
              <Route path="query-builder" element={<ProtectedRoute roles={['admin','manager']}><QueryBuilder /></ProtectedRoute>} />
              <Route path="admin" element={<ProtectedRoute roles={['admin']}><AdminPanel /></ProtectedRoute>} />
              <Route path="audit" element={<ProtectedRoute roles={['admin']}><AuditLog /></ProtectedRoute>} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuditProvider>
      </DataProvider>
    </AuthProvider>
  )
}
