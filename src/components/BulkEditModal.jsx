import { useState } from 'react'
import { X } from 'lucide-react'
import { db } from '../lib/db'
import { useAuth } from '../contexts/AuthContext'
import { useAudit } from '../contexts/AuditContext'
import { CANDIDATE_FIELDS } from '../contexts/DataContext'

const FIELDS = ['technicalScreening','availableYesNo','priority','contractorEmployee','nameOfRecruiter','location','qc','cwb1','cwb2','cwb3','api510','api570','nace1','ndtNde','shutdownTurnaround','pipeline']

export default function BulkEditModal({ ids, onClose, onDone }) {
  const { currentUser } = useAuth()
  const { log } = useAudit()
  const [updates, setUpdates] = useState({})
  const [enabled, setEnabled] = useState({})
  const [saving, setSaving] = useState(false)

  const toggle = (k) => setEnabled(p=>({...p,[k]:!p[k]}))
  const setV = (k,v) => setUpdates(p=>({...p,[k]:v}))

  const handleApply = async () => {
    const active = Object.fromEntries(Object.entries(updates).filter(([k])=>enabled[k]))
    if (!Object.keys(active).length){alert('Enable at least one field');return}
    setSaving(true)
    try {
      await db.candidates.bulkUpdate(ids, active)
      log('BULK_UPDATE',`Bulk updated ${ids.length} candidates: ${Object.keys(active).join(', ')}`,currentUser.id,currentUser.name)
      onDone()
    } catch(e){ console.error(e); setSaving(false) }
  }

  return (
    <div style={{position:'fixed',inset:0,background:'rgba(15,23,42,.45)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:1000,padding:'20px',backdropFilter:'blur(2px)'}}>
      <div style={{background:'var(--surface)',border:'1px solid var(--border)',borderRadius:'20px',width:'100%',maxWidth:'640px',boxShadow:'var(--sh-lg)'}}>
        <div style={{padding:'20px 26px',borderBottom:'1px solid var(--border)',display:'flex',justifyContent:'space-between',alignItems:'center',background:'var(--surface2)',borderRadius:'20px 20px 0 0'}}>
          <div>
            <h2 style={{color:'var(--text)',margin:'0 0 2px',fontSize:'19px',fontWeight:'800'}}>Bulk Edit</h2>
            <p style={{color:'var(--text3)',margin:0,fontSize:'12.5px'}}>{ids.length} candidates selected — check fields to update</p>
          </div>
          <button onClick={onClose} style={{background:'none',border:'1px solid var(--border)',borderRadius:'8px',color:'var(--text3)',cursor:'pointer',padding:'6px 10px',display:'flex'}}><X size={16}/></button>
        </div>

        <div style={{padding:'20px 26px',maxHeight:'58vh',overflowY:'auto'}}>
          <div style={{padding:'10px 14px',background:'var(--blue-l)',borderRadius:'9px',border:'1px solid var(--blue-m)',marginBottom:'16px',fontSize:'12.5px',color:'var(--blue)',fontWeight:'500'}}>
            Only checked fields will be updated on all {ids.length} selected candidates.
          </div>
          {FIELDS.map(k=>{
            const f=CANDIDATE_FIELDS[k]; if(!f) return null
            const on=!!enabled[k]
            return (
              <div key={k} style={{display:'flex',alignItems:'center',gap:'14px',padding:'11px 0',borderBottom:'1px solid var(--border)'}}>
                <input type="checkbox" checked={on} onChange={()=>toggle(k)} style={{width:'16px',height:'16px',cursor:'pointer',accentColor:'var(--blue)'}}/>
                <label onClick={()=>toggle(k)} style={{fontSize:'13.5px',width:'190px',flexShrink:0,color:on?'var(--text)':'var(--text3)',fontWeight:on?'600':'400',cursor:'pointer'}}>{f.label}</label>
                <div style={{flex:1,opacity:on?1:.35,pointerEvents:on?'all':'none'}}>
                  {f.type==='boolean'?(
                    <div style={{display:'flex',gap:'7px'}}>
                      {[true,false].map(v=>(
                        <button key={String(v)} onClick={()=>setV(k,v)}
                          style={{padding:'6px 14px',borderRadius:'7px',border:`1px solid ${updates[k]===v?(v?'var(--green)':'var(--red)'):'var(--border2)'}`,background:updates[k]===v?(v?'var(--green-l)':'var(--red-l)'):'var(--bg)',color:updates[k]===v?(v?'var(--green)':'var(--red)'):'var(--text3)',cursor:'pointer',fontSize:'12.5px',fontWeight:'600'}}>
                          {v?'Yes':'No'}
                        </button>
                      ))}
                    </div>
                  ):f.type==='select'?(
                    <select value={updates[k]||''} onChange={e=>setV(k,e.target.value)}
                      style={{background:'var(--bg)',border:'1px solid var(--border2)',borderRadius:'7px',padding:'7px 11px',color:'var(--text)',fontSize:'13.5px',outline:'none'}}>
                      {f.options.map(o=><option key={o} value={o}>{o||'Select…'}</option>)}
                    </select>
                  ):(
                    <input type="text" value={updates[k]||''} onChange={e=>setV(k,e.target.value)}
                      style={{background:'var(--bg)',border:'1px solid var(--border2)',borderRadius:'7px',padding:'7px 11px',color:'var(--text)',fontSize:'13.5px',outline:'none',minWidth:'200px'}}/>
                  )}
                </div>
              </div>
            )
          })}
        </div>

        <div style={{padding:'16px 26px',borderTop:'1px solid var(--border)',display:'flex',justifyContent:'flex-end',gap:'9px',background:'var(--surface2)',borderRadius:'0 0 20px 20px'}}>
          <button onClick={onClose} className="btn btn-secondary">Cancel</button>
          <button onClick={handleApply} disabled={saving} className="btn btn-primary">
            {saving?<><span className="spinner" style={{borderColor:'rgba(255,255,255,.3)',borderTopColor:'#fff'}}/>Applying…</>:`Apply to ${ids.length} Candidates`}
          </button>
        </div>
      </div>
    </div>
  )
}
