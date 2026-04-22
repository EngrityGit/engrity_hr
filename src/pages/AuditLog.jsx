import { useState, useEffect, useCallback } from 'react'
import { Search, Download, Trash2, RotateCcw, X } from 'lucide-react'
import { db } from '../lib/db'
import { useAuth } from '../contexts/AuthContext'
import { useAudit } from '../contexts/AuditContext'
import './Pages.css'

const ACTION_COLORS = {
  LOGIN:'var(--blue)', LOGOUT:'var(--text3)', CREATE:'var(--green)', UPDATE:'var(--amber)',
  DELETE:'var(--red)', BULK_DELETE:'var(--red)', BULK_UPDATE:'var(--amber)',
  IMPORT:'var(--purple)', EXPORT:'var(--teal)', REVERT:'var(--purple)',
  SCREENING_SAVED:'var(--green)', CREATE_USER:'var(--green)', UPDATE_USER:'var(--amber)',
  DISABLE_USER:'var(--red)', ENABLE_USER:'var(--green)',
}

export default function AuditLog() {
  const { currentUser } = useAuth()
  const { log } = useAudit()
  const [logs, setLogs] = useState([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [actionFilter, setActionFilter] = useState('')
  const PAGE_SIZE = 100

  const load = useCallback(async (pg=1) => {
    setLoading(true)
    try {
      const r = await db.audit.getAll({ search, action:actionFilter }, pg, PAGE_SIZE)
      setLogs(r.data); setTotal(r.count); setPage(pg)
    } catch(e){ console.error(e) }
    finally { setLoading(false) }
  }, [search, actionFilter])

  useEffect(() => { load(1) }, [load])

  const uniqueActions = [...new Set(logs.map(l=>l.action).filter(Boolean))].sort()

  const exportCSV = () => {
    const csv = ['timestamp,action,user,details', ...logs.map(l=>`${l.created_at||l.createdAt},${l.action},${l.user_name||l.userName||l.user_id||l.userId},"${(l.details||'').replace(/"/g,'""')}"`)].join('\n')
    const a=document.createElement('a'); a.href='data:text/csv;charset=utf-8,'+encodeURIComponent(csv)
    a.download=`audit_${new Date().toISOString().split('T')[0]}.csv`; a.click()
  }

  const handleClear = async () => {
    if (!window.confirm('Clear ALL audit logs? This cannot be undone.')) return
    await db.audit.clearAll()
    log('AUDIT_CLEARED','Audit log cleared',currentUser.id,currentUser.name)
    load(1)
  }

  const totalPages = Math.ceil(total/PAGE_SIZE)

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Audit Log</h1>
          <p className="page-subtitle">{total.toLocaleString()} entries — complete activity history</p>
        </div>
        <div className="header-actions">
          <button className="btn btn-secondary" onClick={exportCSV}><Download size={14}/>Export CSV</button>
          <button className="btn btn-danger" onClick={handleClear}><Trash2 size={14}/>Clear All</button>
        </div>
      </div>

      <div className="toolbar">
        <div className="search-wrap">
          <span className="search-icon"><Search size={15}/></span>
          <input className="search-input" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search actions, users, details…"/>
          {search&&<button className="search-clear" onClick={()=>setSearch('')}><X size={14}/></button>}
        </div>
        <select className="filter-select" value={actionFilter} onChange={e=>setActionFilter(e.target.value)}>
          <option value="">All Actions</option>
          {uniqueActions.map(a=><option key={a} value={a}>{a}</option>)}
        </select>
      </div>

      <div className="table-wrap">
        {loading&&<div style={{padding:'7px 16px',background:'var(--blue-l)',borderBottom:'1px solid var(--blue-m)',fontSize:'12px',color:'var(--blue)',fontWeight:'500',display:'flex',alignItems:'center',gap:'7px'}}><span className="spinner" style={{width:'13px',height:'13px',borderWidth:'2px'}}/>Loading…</div>}
        <table className="data-table">
          <thead><tr><th>Timestamp</th><th>Action</th><th>User</th><th>Details</th></tr></thead>
          <tbody>
            {logs.map((l,i)=>(
              <tr key={l.id||i}>
                <td style={{color:'var(--text3)',fontSize:'12px',whiteSpace:'nowrap'}}>{new Date(l.created_at||l.createdAt||'').toLocaleString()}</td>
                <td><span style={{background:(ACTION_COLORS[l.action]||'var(--text3)')+'18',color:ACTION_COLORS[l.action]||'var(--text3)',padding:'3px 10px',borderRadius:'20px',fontSize:'11px',fontWeight:'800',border:`1px solid ${(ACTION_COLORS[l.action]||'#94a3b8')}33`}}>{l.action}</span></td>
                <td style={{color:'var(--text2)',fontSize:'13px',fontWeight:'500'}}>{l.user_name||l.userName||l.user_id||l.userId}</td>
                <td style={{color:'var(--text3)',fontSize:'13px'}}>{l.details}</td>
              </tr>
            ))}
            {!loading&&logs.length===0&&<tr><td colSpan="4"><div className="empty-state"><div className="empty-title">No log entries</div></div></td></tr>}
          </tbody>
        </table>
      </div>

      {totalPages>1&&(
        <div className="pagination">
          <button disabled={page===1} onClick={()=>load(1)}>«</button>
          <button disabled={page===1} onClick={()=>load(page-1)}>‹</button>
          <span>Page <strong>{page}</strong> of {totalPages}</span>
          <button disabled={page===totalPages} onClick={()=>load(page+1)}>›</button>
          <button disabled={page===totalPages} onClick={()=>load(totalPages)}>»</button>
        </div>
      )}
    </div>
  )
}
