import { useState, useEffect } from 'react'
import { Plus, Pencil, ShieldOff, ShieldCheck, Database, Table2, GitBranch, Settings, Columns, Trash2, Check, X, Save, RefreshCw } from 'lucide-react'
import { useAuth, ROLES } from '../contexts/AuthContext'
import { useAudit } from '../contexts/AuditContext'
import { localUsersApi } from '../lib/localStore'
import { POSITION_OPTIONS, savePositionOptions } from '../contexts/DataContext'
import { db } from '../lib/db'
import './Pages.css'

const DB_TABLES = [
  { name:'candidates', description:'All candidate/resource records', color:'var(--blue)' },
  { name:'screenings', description:'Technical screening records', color:'var(--purple)' },
  { name:'candidate_history', description:'Change history & audit trail', color:'var(--amber)' },
  { name:'audit_logs', description:'System activity logs', color:'var(--green)' },
  { name:'user_profiles', description:'User accounts & roles', color:'var(--red)' },
]

const ADMIN_TABS = ['Users','Positions','Database','Integrations']

export default function AdminPanel() {
  const { currentUser } = useAuth()
  const { log } = useAudit()
  const [activeTab, setActiveTab] = useState('Users')
  const [users, setUsers] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [editUser, setEditUser] = useState(null)
  const [form, setForm] = useState({ name:'', email:'', password:'', role:'recruiter' })
  const [msg, setMsg] = useState('')
  const [positions, setPositions] = useState([...POSITION_OPTIONS])
  const [newPos, setNewPos] = useState('')
  const [editPos, setEditPos] = useState(null)
  const [editPosVal, setEditPosVal] = useState('')
  const [dbStats, setDbStats] = useState({})

  const load = () => setUsers(localUsersApi.getAll())
  useEffect(() => { load() }, [])

  useEffect(() => {
    if (activeTab === 'Database') {
      db.candidates.getStats().then(s => setDbStats(s)).catch(()=>{})
    }
  }, [activeTab])

  const set = (k,v) => setForm(p=>({...p,[k]:v}))

  const handleSave = () => {
    if (!form.name||!form.email){setMsg('Name and email required');return}
    if (!editUser&&!form.password){setMsg('Password required for new users');return}
    const avatar = form.name.split(' ').map(w=>w[0]).join('').toUpperCase().slice(0,2)
    if (editUser) {
      localUsersApi.upsert({...editUser,...form,avatar,...(form.password?{}:{password:editUser.password})})
      log('UPDATE_USER',`Updated ${form.email}`,currentUser.id,currentUser.name)
    } else {
      localUsersApi.upsert({...form,avatar,id:`u${Date.now()}`,active:true,createdAt:new Date().toISOString()})
      log('CREATE_USER',`Created ${form.email}`,currentUser.id,currentUser.name)
    }
    setShowForm(false); setEditUser(null); setForm({name:'',email:'',password:'',role:'recruiter'}); setMsg(''); load()
  }

  const addPosition = () => {
    if (!newPos.trim()||positions.includes(newPos.trim())) return
    const updated = [...positions, newPos.trim()]
    setPositions(updated); savePositionOptions(updated); setNewPos('')
  }

  const deletePosition = (p) => {
    const updated = positions.filter(x=>x!==p)
    setPositions(updated); savePositionOptions(updated)
  }

  const savePositionEdit = () => {
    if (!editPosVal.trim()) return
    const updated = positions.map(p=>p===editPos?editPosVal.trim():p)
    setPositions(updated); savePositionOptions(updated); setEditPos(null)
  }

  const active = users.filter(u=>u.active!==false)
  const inactive = users.filter(u=>u.active===false)

  const inputSt = { background:'var(--bg)', border:'1px solid var(--border2)', borderRadius:'var(--r-sm)', padding:'9px 12px', color:'var(--text)', fontSize:'14px', outline:'none', boxSizing:'border-box' }

  return (
    <div className="page">
      <div className="page-header">
        <div><h1 className="page-title">Admin Panel</h1><p className="page-subtitle">System administration, user management, and database configuration</p></div>
      </div>

      <div className="tab-bar" style={{marginBottom:'22px'}}>
        {ADMIN_TABS.map(t=>(
          <button key={t} className={`tab-btn ${activeTab===t?'active':''}`} onClick={()=>setActiveTab(t)}>{t}</button>
        ))}
      </div>

      {/* ── Users Tab ── */}
      {activeTab==='Users'&&(
        <>
          <div className="stat-grid" style={{gridTemplateColumns:'repeat(4,1fr)',marginBottom:'22px'}}>
            {Object.entries(ROLES).map(([role,info])=>(
              <div key={role} className="stat-card" style={{'--accent':info.color}}>
                <div className="stat-val">{active.filter(u=>u.role===role).length}</div>
                <div className="stat-label">{info.label}s</div>
              </div>
            ))}
          </div>

          <div style={{display:'flex',justifyContent:'flex-end',marginBottom:'16px'}}>
            <button className="btn btn-primary" onClick={()=>{setEditUser(null);setForm({name:'',email:'',password:'',role:'recruiter'});setShowForm(true)}}><Plus size={14}/>Add User</button>
          </div>

          {showForm&&(
            <div className="card" style={{marginBottom:'22px',border:`2px solid var(--blue)`}}>
              <h3 style={{fontSize:'15px',fontWeight:'700',color:'var(--text)',marginBottom:'18px'}}>{editUser?`Edit — ${editUser.name}`:'New User'}</h3>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'14px'}}>
                {[['name','Full Name','text','Jane Smith'],['email','Email','email','jane@co.com'],['password','Password','password',editUser?'Leave blank to keep':'Min 6 chars']].map(([k,l,t,ph])=>(
                  <div key={k}>
                    <label className="form-label">{l}</label>
                    <input type={t} style={{...inputSt,width:'100%'}} value={form[k]} onChange={e=>set(k,e.target.value)} placeholder={ph}
                      onFocus={e=>e.target.style.borderColor='var(--blue)'} onBlur={e=>e.target.style.borderColor='var(--border2)'}/>
                  </div>
                ))}
                <div>
                  <label className="form-label">Role</label>
                  <div style={{display:'flex',gap:'7px',flexWrap:'wrap',marginTop:'5px'}}>
                    {Object.entries(ROLES).map(([r,info])=>(
                      <button key={r} onClick={()=>set('role',r)}
                        style={{padding:'7px 14px',borderRadius:'8px',border:`2px solid ${form.role===r?info.color:'var(--border)'}`,background:form.role===r?info.color+'15':'var(--bg)',color:form.role===r?info.color:'var(--text3)',cursor:'pointer',fontSize:'13px',fontWeight:'700',transition:'all .15s'}}>
                        {info.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              {msg&&<p style={{color:'var(--red)',fontSize:'13px',margin:'12px 0 0',fontWeight:'500'}}>⚠ {msg}</p>}
              <div style={{display:'flex',gap:'9px',marginTop:'18px'}}>
                <button className="btn btn-primary" onClick={handleSave}>{editUser?'Save Changes':'Create User'}</button>
                <button className="btn btn-secondary" onClick={()=>{setShowForm(false);setMsg('')}}>Cancel</button>
              </div>
            </div>
          )}

          <div className="card" style={{marginBottom:'16px'}}>
            <div className="card-title">Active Users ({active.length})</div>
            <div className="table-wrap" style={{boxShadow:'none',border:'1px solid var(--border)'}}>
              <table className="data-table">
                <thead><tr><th>User</th><th>Email</th><th>Role</th><th>Created</th><th>Actions</th></tr></thead>
                <tbody>
                  {active.map(u=>(
                    <tr key={u.id}>
                      <td><div style={{display:'flex',alignItems:'center',gap:'9px'}}>
                        <div style={{width:'32px',height:'32px',borderRadius:'8px',background:'var(--blue-l)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'11px',fontWeight:'800',color:'var(--blue)'}}>{u.avatar||u.name?.[0]}</div>
                        <span style={{fontWeight:'600',color:'var(--text)'}}>{u.name}</span>
                      </div></td>
                      <td style={{color:'var(--text3)'}}>{u.email}</td>
                      <td><span style={{background:ROLES[u.role]?.color+'18',color:ROLES[u.role]?.color,padding:'3px 11px',borderRadius:'20px',fontSize:'11.5px',fontWeight:'700',border:`1px solid ${ROLES[u.role]?.color}33`}}>{ROLES[u.role]?.label||u.role}</span></td>
                      <td style={{color:'var(--text4)',fontSize:'12.5px'}}>{new Date(u.createdAt||Date.now()).toLocaleDateString()}</td>
                      <td><div style={{display:'flex',gap:'4px'}}>
                        {u.id!==currentUser.id&&<>
                          <button className="btn-icon" onClick={()=>{setEditUser(u);setForm({name:u.name,email:u.email,password:'',role:u.role});setShowForm(true)}}><Pencil size={13}/></button>
                          <button className="btn-icon danger" onClick={()=>{localUsersApi.upsert({...u,active:false});load()}}><ShieldOff size={13}/></button>
                        </>}
                        {u.id===currentUser.id&&<span style={{fontSize:'11.5px',color:'var(--text4)',padding:'4px 8px'}}>You</span>}
                      </div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Permissions matrix */}
          <div className="card">
            <div className="card-title">Permissions Matrix</div>
            <div className="table-wrap" style={{boxShadow:'none',border:'1px solid var(--border)'}}>
              <table className="data-table">
                <thead><tr><th>Role</th>{['View','Add/Edit','Delete','Export','Bulk','Screen','Query Builder','Admin','Audit Log'].map(p=><th key={p} style={{textAlign:'center'}}>{p}</th>)}</tr></thead>
                <tbody>{Object.entries(ROLES).map(([role,info])=>{
                  const p=info.permissions
                  const checks=[p.includes('read'),p.includes('write'),p.includes('delete'),p.includes('export'),p.includes('bulk'),p.includes('screen'),p.includes('export'),p.includes('admin'),p.includes('admin')]
                  return (
                    <tr key={role}>
                      <td><span style={{color:info.color,fontWeight:'700',fontSize:'13.5px'}}>{info.label}</span></td>
                      {checks.map((v,i)=><td key={i} style={{textAlign:'center'}}><span style={{color:v?'var(--green)':'#d1d5db',fontSize:'15px',fontWeight:'700'}}>{v?'✓':'✗'}</span></td>)}
                    </tr>
                  )
                })}</tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* ── Positions Tab ── */}
      {activeTab==='Positions'&&(
        <div className="card">
          <div className="card-title" style={{display:'flex',alignItems:'center',gap:'7px',marginBottom:'18px'}}><Settings size={13}/>Position Options (Dropdown)</div>
          <p style={{color:'var(--text3)',fontSize:'13.5px',marginBottom:'16px'}}>These options appear in the Position field dropdown for all users. Managers and Recruiters can also type custom values.</p>
          <div style={{display:'flex',gap:'9px',marginBottom:'18px'}}>
            <input value={newPos} onChange={e=>setNewPos(e.target.value)} placeholder="Add new position…" onKeyDown={e=>e.key==='Enter'&&addPosition()}
              style={{flex:1,background:'var(--bg)',border:'1px solid var(--border2)',borderRadius:'var(--r-md)',padding:'9px 14px',color:'var(--text)',fontSize:'14px',outline:'none'}}
              onFocus={e=>e.target.style.borderColor='var(--blue)'} onBlur={e=>e.target.style.borderColor='var(--border2)'}/>
            <button className="btn btn-primary" onClick={addPosition}><Plus size={14}/>Add</button>
          </div>
          <div style={{display:'flex',flexDirection:'column',gap:'4px'}}>
            {positions.map((p,i)=>(
              <div key={i} style={{display:'flex',alignItems:'center',gap:'10px',padding:'9px 12px',background:'var(--bg)',borderRadius:'9px',border:'1px solid var(--border)'}}>
                {editPos===p ? (
                  <>
                    <input value={editPosVal} onChange={e=>setEditPosVal(e.target.value)} autoFocus onKeyDown={e=>e.key==='Enter'&&savePositionEdit()}
                      style={{flex:1,background:'var(--surface)',border:'1px solid var(--blue)',borderRadius:'6px',padding:'6px 10px',color:'var(--text)',fontSize:'13.5px',outline:'none'}}/>
                    <button className="btn-icon" onClick={savePositionEdit} title="Save"><Check size={14} color="var(--green)"/></button>
                    <button className="btn-icon" onClick={()=>setEditPos(null)} title="Cancel"><X size={14}/></button>
                  </>
                ) : (
                  <>
                    <span style={{flex:1,fontSize:'13.5px',color:'var(--text)',fontWeight:'500'}}>{p}</span>
                    <button className="btn-icon" onClick={()=>{setEditPos(p);setEditPosVal(p)}}><Pencil size={13}/></button>
                    <button className="btn-icon danger" onClick={()=>deletePosition(p)}><Trash2 size={13}/></button>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Database Tab ── */}
      {activeTab==='Database'&&(
        <>
          <div style={{background:'var(--amber-l)',border:'1px solid var(--amber-m)',borderRadius:'var(--r-lg)',padding:'14px 18px',marginBottom:'20px',fontSize:'13.5px',color:'var(--amber)',display:'flex',alignItems:'center',gap:'9px'}}>
            <Database size={15}/>
            <span><strong>Database Schema Management</strong> — Changes here affect the Supabase database directly. The app auto-maps your field definitions. To add permanent new columns, update the Supabase schema.sql and re-run.</span>
          </div>

          {/* Table stats */}
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(200px,1fr))',gap:'12px',marginBottom:'22px'}}>
            {DB_TABLES.map(t=>(
              <div key={t.name} className="card card-sm" style={{borderLeft:`3px solid ${t.color}`}}>
                <div style={{display:'flex',alignItems:'center',gap:'8px',marginBottom:'6px'}}>
                  <Table2 size={14} color={t.color}/>
                  <span style={{fontWeight:'700',fontSize:'13px',color:'var(--text)'}}>{t.name}</span>
                </div>
                <div style={{fontSize:'12px',color:'var(--text3)'}}>{t.description}</div>
                {t.name==='candidates'&&dbStats.total!==undefined&&(
                  <div style={{marginTop:'8px',fontWeight:'800',fontSize:'22px',color:t.color}}>{(dbStats.total||0).toLocaleString()}</div>
                )}
              </div>
            ))}
          </div>

          {/* Database diagram */}
          <div className="card" style={{marginBottom:'18px'}}>
            <div className="card-title" style={{display:'flex',alignItems:'center',gap:'7px'}}><GitBranch size={13}/>Table Relationships</div>
            <div style={{overflowX:'auto',padding:'10px 0'}}>
              <svg viewBox="0 0 700 320" xmlns="http://www.w3.org/2000/svg" style={{width:'100%',maxWidth:'700px',height:'auto'}}>
                {/* candidates — central */}
                <rect x="240" y="120" width="140" height="80" rx="10" fill="var(--blue-l)" stroke="var(--blue)" strokeWidth="1.5"/>
                <text x="310" y="155" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--blue)">candidates</text>
                <text x="310" y="172" textAnchor="middle" fontSize="10" fill="var(--text3)">id (PK), 100+ fields</text>
                <text x="310" y="186" textAnchor="middle" fontSize="10" fill="var(--text3)">expiry dates, docs</text>
                {/* screenings */}
                <rect x="30" y="30" width="140" height="60" rx="10" fill="var(--purple-l)" stroke="var(--purple)" strokeWidth="1.5"/>
                <text x="100" y="58" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--purple)">screenings</text>
                <text x="100" y="74" textAnchor="middle" fontSize="10" fill="var(--text3)">candidate_id (FK)</text>
                <line x1="170" y1="60" x2="240" y2="140" stroke="var(--border2)" strokeWidth="1.5" strokeDasharray="5,3"/>
                {/* candidate_history */}
                <rect x="530" y="30" width="140" height="60" rx="10" fill="var(--amber-l)" stroke="var(--amber)" strokeWidth="1.5"/>
                <text x="600" y="55" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--amber)">candidate_history</text>
                <text x="600" y="71" textAnchor="middle" fontSize="10" fill="var(--text3)">candidate_id (FK)</text>
                <line x1="530" y1="60" x2="380" y2="140" stroke="var(--border2)" strokeWidth="1.5" strokeDasharray="5,3"/>
                {/* audit_logs */}
                <rect x="30" y="220" width="140" height="60" rx="10" fill="var(--green-l)" stroke="var(--green)" strokeWidth="1.5"/>
                <text x="100" y="248" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--green)">audit_logs</text>
                <text x="100" y="264" textAnchor="middle" fontSize="10" fill="var(--text3)">user_id, action, ts</text>
                {/* user_profiles */}
                <rect x="530" y="220" width="140" height="60" rx="10" fill="var(--red-l)" stroke="var(--red)" strokeWidth="1.5"/>
                <text x="600" y="248" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--red)">user_profiles</text>
                <text x="600" y="264" textAnchor="middle" fontSize="10" fill="var(--text3)">id, role, active</text>
                {/* Labels */}
                <text x="170" y="100" fontSize="10" fill="var(--text4)" textAnchor="middle">1:many</text>
                <text x="490" y="100" fontSize="10" fill="var(--text4)" textAnchor="middle">1:many</text>
              </svg>
            </div>
          </div>

          {/* Schema SQL snippet */}
          <div className="card">
            <div className="card-title" style={{display:'flex',alignItems:'center',gap:'7px',marginBottom:'12px'}}><Database size={13}/>Quick Schema Reference</div>
            <p style={{color:'var(--text3)',fontSize:'13px',marginBottom:'12px'}}>To add a new column to the candidates table in Supabase, run in the SQL Editor:</p>
            <pre style={{background:'var(--bg)',border:'1px solid var(--border)',borderRadius:'9px',padding:'14px',fontSize:'12px',color:'var(--text2)',overflowX:'auto',fontFamily:"'DM Mono',monospace",lineHeight:'1.7'}}>
{`-- Add a new column to candidates
ALTER TABLE public.candidates 
  ADD COLUMN IF NOT EXISTS my_new_field text;

-- Add with an expiry date pairing
ALTER TABLE public.candidates
  ADD COLUMN IF NOT EXISTS my_cert boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS my_cert_expiry date;

-- Then add the field to DataContext.jsx:
-- myNewField: { label:'My New Field', type:'text', group:'certs', hasExpiry:true }`}
            </pre>
          </div>
        </>
      )}

      {/* ── Integrations Tab ── */}
      {activeTab==='Integrations'&&(
        <div>
          {[
            {
              name:'BambooHR', icon:'🌿', color:'#6ba55f', status:'Not connected',
              description:'Pull employee data, job tables, payroll summaries, and more from your BambooHR account.',
              fields:[{label:'API Key',key:'bamboo_key',type:'password'},{label:'Subdomain',key:'bamboo_subdomain',type:'text',placeholder:'yourcompany'}],
              actions:['Connect','Test Connection','Pull Employees','Pull Job Tables','Pull Payroll']
            },
            {
              name:'Workday', icon:'⚡', color:'#f97316', status:'Not connected',
              description:'Sync candidate data bidirectionally with Workday HCM.',
              fields:[{label:'API Endpoint',key:'workday_url',type:'text'},{label:'Client ID',key:'workday_id',type:'text'},{label:'Client Secret',key:'workday_secret',type:'password'}],
              actions:['Connect','Sync Now']
            },
            {
              name:'SAP SuccessFactors', icon:'🔷', color:'#0070d1', status:'Not connected',
              description:'Connect to SAP SuccessFactors to import/export employee records.',
              fields:[{label:'API URL',key:'sap_url',type:'text'},{label:'Company ID',key:'sap_company',type:'text'}],
              actions:['Connect','Sync Now']
            },
            {
              name:'Custom API / Webhook', icon:'🔌', color:'#64748b', status:'Not connected',
              description:'Connect to any HRM system or website via REST API or webhook. Supports basic auth, bearer token, and API key.',
              fields:[{label:'API Base URL',key:'custom_url',type:'text'},{label:'Auth Header',key:'custom_auth',type:'text',placeholder:'Bearer your-token'},{label:'Webhook Secret',key:'custom_webhook',type:'password'}],
              actions:['Test Connection','Configure','View Payload']
            },
          ].map(integration => (
            <div key={integration.name} className="card" style={{marginBottom:'16px',borderLeft:`3px solid ${integration.color}`}}>
              <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:'14px'}}>
                <div style={{display:'flex',alignItems:'center',gap:'10px'}}>
                  <span style={{fontSize:'24px'}}>{integration.icon}</span>
                  <div>
                    <div style={{fontWeight:'800',fontSize:'16px',color:'var(--text)'}}>{integration.name}</div>
                    <div style={{fontSize:'12px',color:'var(--text3)',marginTop:'2px'}}>{integration.description}</div>
                  </div>
                </div>
                <span style={{background:'var(--bg)',border:'1px solid var(--border)',padding:'3px 12px',borderRadius:'20px',fontSize:'11.5px',fontWeight:'600',color:'var(--text3)'}}>{integration.status}</span>
              </div>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'12px',marginBottom:'14px'}}>
                {integration.fields.map(f=>(
                  <div key={f.key}>
                    <label className="form-label">{f.label}</label>
                    <input type={f.type||'text'} placeholder={f.placeholder||f.label+'…'}
                      style={{width:'100%',background:'var(--bg)',border:'1px solid var(--border2)',borderRadius:'var(--r-sm)',padding:'8px 12px',color:'var(--text)',fontSize:'13.5px',outline:'none',boxSizing:'border-box'}}
                      onFocus={e=>e.target.style.borderColor='var(--blue)'} onBlur={e=>e.target.style.borderColor='var(--border2)'}/>
                  </div>
                ))}
              </div>
              <div style={{display:'flex',gap:'8px',flexWrap:'wrap'}}>
                {integration.actions.map(a=>(
                  <button key={a} className="btn btn-secondary" style={{fontSize:'12.5px',padding:'7px 14px'}} onClick={()=>alert(`${a} for ${integration.name} — configure your API credentials and this will connect to the live integration endpoint.`)}>
                    {a==='Connect'?<RefreshCw size={12}/>:a==='Sync Now'?<RefreshCw size={12}/>:null}
                    {a}
                  </button>
                ))}
              </div>
            </div>
          ))}

          {/* BambooHR specific note */}
          <div className="card" style={{background:'#f0faf0',border:'1px solid #6ba55f33'}}>
            <div style={{fontWeight:'800',fontSize:'14px',color:'#6ba55f',marginBottom:'10px'}}>🌿 BambooHR Integration Details</div>
            <p style={{color:'var(--text2)',fontSize:'13.5px',lineHeight:'1.7',marginBottom:'12px'}}>
              Once connected, HRM Pro can pull the following from BambooHR:
            </p>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'8px'}}>
              {['Employee Directory (name, email, phone, job title, department)','Job Tables (positions, departments, employment types)','Payroll Summary (compensation, pay grades)','Time-off Records (vacation, sick leave)','Custom Fields (any custom BambooHR fields)','Documents (employment contracts, onboarding docs)'].map(item=>(
                <div key={item} style={{display:'flex',alignItems:'flex-start',gap:'8px',fontSize:'13px',color:'var(--text2)',padding:'6px 0',borderBottom:'1px solid var(--border)'}}>
                  <Check size={13} color="#6ba55f" style={{flexShrink:0,marginTop:'2px'}}/>
                  {item}
                </div>
              ))}
            </div>
            <p style={{color:'var(--text3)',fontSize:'12px',marginTop:'12px'}}>
              Note: BambooHR API key available in BambooHR Settings → API Keys. Your subdomain is the part before .bamboohr.com in your URL.
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
