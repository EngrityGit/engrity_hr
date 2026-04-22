import { useState } from 'react'
import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { LayoutDashboard, Users, ClipboardList, Sparkles, Filter, Settings, ScrollText, LogOut, Hexagon, ChevronLeft, ChevronRight, Database } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useAudit } from '../contexts/AuditContext'
import { DB_MODE } from '../lib/db'
import './Layout.css'

const NAV = [
  { path:'/dashboard', icon:LayoutDashboard, label:'Dashboard', roles:['admin','manager','recruiter','viewer'] },
  { path:'/candidates', icon:Users, label:'Candidates', roles:['admin','manager','recruiter','viewer'] },
  { path:'/screening', icon:ClipboardList, label:'Technical Screening', roles:['admin','manager','recruiter'] },
  { path:'/ai-search', icon:Sparkles, label:'AI Search', roles:['admin','manager','recruiter'] },
  { path:'/query-builder', icon:Filter, label:'Query Builder', roles:['admin','manager'] },
  { path:'/audit', icon:ScrollText, label:'Audit Log', roles:['admin'] },
  { path:'/admin', icon:Settings, label:'Admin Panel', roles:['admin'] },
]

export default function Layout() {
  const { currentUser, logout } = useAuth()
  const { log } = useAudit()
  const navigate = useNavigate()
  const [open, setOpen] = useState(true)

  const handleLogout = () => {
    log('LOGOUT','User logged out',currentUser.id,currentUser.name)
    logout(); navigate('/login')
  }

  const visible = NAV.filter(n => n.roles.includes(currentUser?.role))

  return (
    <div className={`layout ${open?'sidebar-open':'sidebar-closed'}`}>
      <aside className="sidebar">
        <div className="sidebar-header">
<div className="logo">
  <div className="logo-mark">
    <img src="/logo.svg" alt="Engrity HR Logo" width={24} height={24} />
  </div>
  {open && (
    <div>
      <div className="logo-text">Engrity HR</div>
      <div className="logo-sub">Resource Management</div>
    </div>
  )}
</div>
          <button className="sidebar-toggle" onClick={() => setOpen(!open)}>
            {open ? <ChevronLeft size={13}/> : <ChevronRight size={13}/>}
          </button>
        </div>
        <nav className="sidebar-nav">
          {visible.map(item => {
            const Icon = item.icon
            return (
              <NavLink key={item.path} to={item.path} title={item.label}
                className={({isActive}) => `nav-item ${isActive?'active':''}`}>
                <span className="nav-icon"><Icon size={17} strokeWidth={2}/></span>
                {open && <span className="nav-label">{item.label}</span>}
              </NavLink>
            )
          })}
        </nav>
        <div className="sidebar-footer">
          <div className="user-info">
            <div className="avatar">{currentUser?.avatar || currentUser?.name?.[0]}</div>
            {open && (
              <div className="user-details">
                <div className="user-name">{currentUser?.name}</div>
                <div className="user-role">{currentUser?.role}</div>
              </div>
            )}
          </div>
          {open && (
            <span className="db-badge" style={{background:DB_MODE==='supabase'?'#dcfce7':'#fef3c7',color:DB_MODE==='supabase'?'#16a34a':'#d97706'}}>
              {DB_MODE==='supabase'?'Cloud':'Local'}
            </span>
          )}
          <button className="logout-btn" onClick={handleLogout} title="Log out">
            <LogOut size={15}/>
          </button>
        </div>
      </aside>
      <main className="main-content">
        <Outlet/>
      </main>
    </div>
  )
}
