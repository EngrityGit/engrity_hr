import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Download, History, ClipboardList, Pencil, RotateCcw, CheckCircle, XCircle, Clock, Award, Phone, Mail, MapPin, User, AlertTriangle, FileText, ChevronDown, ChevronRight } from 'lucide-react'
import { db } from '../lib/db'
import { useAuth } from '../contexts/AuthContext'
import { useAudit } from '../contexts/AuditContext'
import { CANDIDATE_FIELDS, FIELD_GROUPS, TRADE_RATING_KEYS, calcOverallRating } from '../contexts/DataContext'
import CandidateModal from '../components/CandidateModal'
import './Pages.css'

const CERT_PAIRS = [
  ['cwb1','cwb1Expiry'],['cwb2','cwb2Expiry'],['cwb3','cwb3Expiry'],
  ['api510','api510Expiry'],['api570','api570Expiry'],['api571','api571Expiry'],
  ['api577','api577Expiry'],['api580','api580Expiry'],['api650','api650Expiry'],
  ['api653','api653Expiry'],['api936','api936Expiry'],['api1104','api1104Expiry'],
  ['api1169','api1169Expiry'],['api1570','api1570Expiry'],['api1650','api1650Expiry'],
  ['nace1','nace1Expiry'],['nace2','nace2Expiry'],['nace3','nace3Expiry'],
  ['asmeB311','asmeB311Expiry'],['asmeB313','asmeB313Expiry'],
  ['csa4759','csa4759Expiry'],['csaZ662','csaZ662Expiry'],['asme89','asme89Expiry'],
]
const SAFETY_PAIRS = [
  ['csts','cstsExpiry',true],['w',null,false],['h','hExpiry',true],
  ['f','fExpiry',true],['c','cExpiry',true],['sfa','sfaExpiry',true],['cso',null,false],
]
const ACTION_COLOR = {CREATE:'var(--green)',UPDATE:'var(--blue)',DELETE:'var(--red)',REVERT:'var(--purple)',IMPORT:'var(--amber)',SCREENING:'var(--teal)',BULK_UPDATE:'var(--blue)'}

function isExpiringSoon(dateStr) {
  if (!dateStr) return false
  const d = new Date(dateStr)
  const diff = (d - new Date()) / (1000*60*60*24)
  return diff <= 90 && diff > 0
}
function isExpired(dateStr) {
  if (!dateStr) return false
  return new Date(dateStr) < new Date()
}
function ExpiryBadge({ expiry }) {
  if (!expiry) return <span style={{color:'var(--text4)',fontSize:'11px'}}>No expiry set</span>
  const expired = isExpired(expiry)
  const soon = isExpiringSoon(expiry)
  return (
    <span style={{
      fontSize:'11px', fontWeight:'600', padding:'2px 8px', borderRadius:'10px',
      background: expired ? 'var(--red-l)' : soon ? 'var(--amber-l)' : 'var(--green-l)',
      color: expired ? 'var(--red)' : soon ? 'var(--amber)' : 'var(--green)',
      border: `1px solid ${expired ? 'var(--red-m)' : soon ? 'var(--amber-m)' : 'var(--green-m)'}`,
      display: 'inline-flex', alignItems: 'center', gap: '4px',
    }}>
      {expired && <AlertTriangle size={9}/>}
      {expired ? 'Expired' : soon ? 'Expiring soon' : ''} {expiry}
    </span>
  )
}


function FieldVal({ val, field }) {
  if (val === undefined || val === null || val === '') return <span style={{color:'var(--text4)'}}>—</span>
  if (field.type === 'boolean' || val === true || val === false) {
    const yes = val === true || val === 'Yes' || val === 'yes'
    return <span style={{color:yes?'var(--green)':'var(--text4)',fontWeight:'600',display:'inline-flex',alignItems:'center',gap:'5px'}}>
      {yes ? <CheckCircle size={14}/> : <XCircle size={14}/>}{yes ? 'Yes' : 'No'}
    </span>
  }
  if (field.type === 'textarea') return <div style={{whiteSpace:'pre-wrap',lineHeight:'1.7',color:'var(--text2)'}}>{val}</div>
  if (field.type === 'number' && val) return (
    <div style={{display:'flex',alignItems:'center',gap:'8px'}}>
      <div style={{width:`${Math.round(parseFloat(val)/10*100)}%`,maxWidth:'120px',height:'6px',background:'var(--blue)',borderRadius:'3px',minWidth:'4px'}}/>
      <span style={{fontWeight:'700',color:'var(--blue)',fontSize:'16px'}}>{val}</span>
      <span style={{color:'var(--text4)',fontSize:'12px'}}>/10</span>
    </div>
  )
  return <span style={{color:'var(--text2)'}}>{String(val)}</span>
}

// Collapsible section
function CollapsibleSection({ title, children, defaultOpen = true, count }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div style={{marginBottom:'14px'}}>
      <button onClick={() => setOpen(!open)} style={{width:'100%',display:'flex',alignItems:'center',gap:'8px',background:'none',border:'none',cursor:'pointer',padding:'10px 0',borderBottom:`1px solid var(--border)`}}>
        {open ? <ChevronDown size={15} color="var(--text3)"/> : <ChevronRight size={15} color="var(--text3)"/>}
        <span style={{fontWeight:'700',fontSize:'14px',color:'var(--text)',flex:1,textAlign:'left'}}>{title}</span>
        {count > 0 && <span style={{background:'var(--blue)',color:'#fff',fontSize:'10px',fontWeight:'800',padding:'1px 7px',borderRadius:'10px'}}>{count}</span>}
      </button>
      {open && <div style={{paddingTop:'8px'}}>{children}</div>}
    </div>
  )
}

export default function CandidateDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { currentUser, can } = useAuth()
  const { log } = useAudit()

  const [candidate, setCandidate] = useState(null)
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [showEdit, setShowEdit] = useState(false)
  const [showHistory, setShowHistory] = useState(false)
  const [activeTab, setActiveTab] = useState('overview')

const load = async () => {
    try {
      const [c, h] = await Promise.all([db.candidates.getById(id), db.history.getByCandidateId(id)])
      if (c) {
        // This is the "Magic" fix: 
        // It maps the underscore version to the camelCase version immediately
        const normalizedCandidate = {
          ...c,
          firstName: c.firstName || c.first_name, // use either one that exists
          lastName: c.lastName || c.last_name,
        }
        
        const sr = calcOverallRating(normalizedCandidate)
        setCandidate({ ...normalizedCandidate, skillRating: sr ?? normalizedCandidate.skillRating })
      } else {
        setCandidate(null)
      }
      setHistory(h || [])
    } catch (e) { 
      console.error(e) 
    } finally { 
      setLoading(false) 
    }
  }

  useEffect(() => { load() }, [id])

  const handleRevert = async (entry) => {
    const oldData = typeof entry.old_data === 'string' ? JSON.parse(entry.old_data || 'null') : entry.oldData
    if (!oldData || !window.confirm('Revert to this version?')) return
    await db.candidates.update(id, oldData)
    await db.history.add(id, 'REVERT', candidate, oldData, currentUser.id)
    log('REVERT', `Reverted ${id}`, currentUser.id, currentUser.name)
    load()
  }

  const exportProfile = () => {
    const lines = Object.entries(CANDIDATE_FIELDS).map(([k, f]) => `${f.label},${JSON.stringify(candidate[k] ?? '')}`)
    const a = document.createElement('a')
    a.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent('Field,Value\n' + lines.join('\n'))
    a.download = `${candidate.firstName}_${candidate.lastName}_profile.csv`; a.click()
  }

  if (loading) return (
    <div className="page">
      {['32px','140px','200px','300px'].map((h,i) => <div key={i} className="skeleton" style={{height:h,marginBottom:'16px'}}/>)}
    </div>
  )
  if (!candidate) return (
    <div className="page"><div className="empty-state"><div className="empty-title">Candidate not found</div>
      <button className="btn btn-primary" style={{marginTop:16}} onClick={() => navigate('/candidates')}>Back to Candidates</button>
    </div></div>
  )

  const isAvail = candidate.availableYesNo === 'Yes' || candidate.availableYesNo === true
  const isHired = candidate.availableYesNo === 'Currently Hired'
  const initials = ((candidate.firstName || '?')[0] + (candidate.lastName || '?')[0]).toUpperCase()
  const activeCerts = CERT_PAIRS.filter(([k]) => candidate[k] === true)
  const activeSafety = SAFETY_PAIRS.filter(([k]) => candidate[k] === true)
  const expiringSoon = [...activeCerts, ...activeSafety].filter(([, ek]) => ek && isExpiringSoon(candidate[ek]))
  const expired = [...activeCerts, ...activeSafety].filter(([, ek]) => ek && isExpired(candidate[ek]))

  const TABS = [
    { id:'overview', label:'Overview' },
    { id:'certs', label:`Certifications${activeCerts.length ? ` (${activeCerts.length})` : ''}` },
    { id:'safety', label:`Safety Tickets${activeSafety.length ? ` (${activeSafety.length})` : ''}` },
    { id:'trade_ratings', label:'Trade Ratings' },
    { id:'details', label:'Full Details' },
    { id:'documents', label:'Documents' },
  ]

  return (
    <div className="page">
      <div className="page-header">
        <button className="btn btn-ghost" onClick={() => navigate('/candidates')} style={{gap:'6px'}}>
          <ArrowLeft size={15}/> Back
        </button>
        <div className="header-actions">
          {(expired.length > 0 || expiringSoon.length > 0) && (
            <span style={{background:'var(--red-l)',border:'1px solid var(--red-m)',borderRadius:'var(--r-md)',padding:'6px 13px',fontSize:'12.5px',color:'var(--red)',fontWeight:'600',display:'flex',alignItems:'center',gap:'5px'}}>
              <AlertTriangle size={13}/> {expired.length} expired · {expiringSoon.length} expiring soon
            </span>
          )}
          <button className="btn btn-secondary" onClick={exportProfile}><Download size={14}/> Export</button>
          <button className={`btn btn-secondary ${showHistory?'active':''}`} onClick={() => setShowHistory(!showHistory)}>
            <History size={14}/> History {history.length > 0 && <span className="badge">{history.length}</span>}
          </button>
          {can('screen') && <button className="btn btn-secondary" onClick={() => navigate(`/screening/${id}`)}><ClipboardList size={14}/> Screen</button>}
          {can('write') && <button className="btn btn-primary" onClick={() => setShowEdit(true)}><Pencil size={14}/> Edit</button>}
        </div>
      </div>

      {/* Hero */}
      <div className="profile-hero">
        <div className="profile-avatar">{initials}</div>
        <div className="profile-info" style={{flex:1,minWidth:200}}>
<h1 className="profile-name">
  {candidate.first_name || 'Unknown'} { candidate.last_name || 'Name'}
</h1>          <div className="profile-meta">
            {candidate.position && <span className="meta-tag">{candidate.position}</span>}
            <span className={`pill ${isHired?'pill-teal':isAvail?'pill-green':'pill-red'}`} style={{fontSize:'12px'}}>
              {isAvail ? <CheckCircle size={11}/> : isHired ? null : <XCircle size={11}/>}
              {candidate.availableYesNo || 'Status Unknown'}
            </span>
            {candidate.priority && (
              <span style={{color:{'1':'var(--red)','2':'var(--amber)','3':'var(--red)'}[candidate.priority]||'var(--text3)',fontWeight:'800',fontSize:'12px',background:{'1':'var(--red-l)','2':'var(--amber-l)','3':'var(--red-l)'}[candidate.priority]||'var(--bg)',padding:'3px 10px',borderRadius:'20px',border:'1px solid currentColor',opacity:.9}}>
                P{candidate.priority}
              </span>
            )}
            {candidate.contractorEmployee && (
              <span className={`pill ${candidate.contractorEmployee==='Contractor'?'pill-blue':candidate.contractorEmployee==='Employee'?'pill-purple':'pill-teal'}`}>{candidate.contractorEmployee}</span>
            )}
          </div>
          <div className="profile-contact">
            {candidate.phone && <span style={{display:'flex',alignItems:'center',gap:'5px'}}><Phone size={13}/>{candidate.phone}</span>}
            {candidate.email && <a href={`mailto:${candidate.email}`} style={{display:'flex',alignItems:'center',gap:'5px',color:'var(--blue)'}}><Mail size={13}/>{candidate.email}</a>}
            {candidate.location && <span style={{display:'flex',alignItems:'center',gap:'5px'}}><MapPin size={13}/>{candidate.location}</span>}
            {candidate.nameOfRecruiter && <span style={{display:'flex',alignItems:'center',gap:'5px'}}><User size={13}/>Recruiter: {candidate.nameOfRecruiter}</span>}
            {candidate.lastUpdated && <span style={{display:'flex',alignItems:'center',gap:'5px',color:'var(--text4)'}}><Clock size={13}/>Updated: {candidate.lastUpdated}</span>}
          </div>
        </div>
        <div className="qs-grid">
          <div className="qs-item">
            <div className="qs-val" style={{color:candidate.technicalScreening==='Completed'?'var(--green)':candidate.technicalScreening==='Cancelled'?'var(--red)':'var(--amber)',fontSize:'12px',fontWeight:'700'}}>{candidate.technicalScreening||'—'}</div>
            <div className="qs-label">Screening</div>
          </div>
          <div className="qs-item">
            <div className="qs-val" style={{color:'var(--blue)'}}>{candidate.experience||'—'}</div>
            <div className="qs-label">Experience</div>
          </div>
          <div className="qs-item">
            <div className="qs-val" style={{color:'var(--purple)'}}>{candidate.skillRating||'—'}</div>
            <div className="qs-label">Skill Avg</div>
          </div>
          <div className="qs-item">
            <div className="qs-val" style={{fontSize:'13px'}}>{candidate.contractorRates||candidate.employeeRates||'—'}</div>
            <div className="qs-label">Rate</div>
          </div>
        </div>
      </div>

      {/* Alerts */}
      {(expired.length > 0 || expiringSoon.length > 0) && (
        <div style={{background:'var(--red-l)',border:'1px solid var(--red-m)',borderRadius:'var(--r-lg)',padding:'13px 18px',marginBottom:'18px',display:'flex',gap:'12px',alignItems:'flex-start'}}>
          <AlertTriangle size={18} color="var(--red)" style={{flexShrink:0,marginTop:'1px'}}/>
          <div>
            <div style={{fontWeight:'700',color:'var(--red)',fontSize:'13.5px',marginBottom:'5px'}}>Certification Alerts</div>
            {expired.map(([k,ek]) => <div key={k} style={{fontSize:'13px',color:'var(--red)',marginBottom:'3px'}}>• <strong>{CANDIDATE_FIELDS[k]?.label}</strong> expired {candidate[ek]}</div>)}
            {expiringSoon.map(([k,ek]) => <div key={k} style={{fontSize:'13px',color:'var(--amber)',marginBottom:'3px'}}>• <strong>{CANDIDATE_FIELDS[k]?.label}</strong> expiring {candidate[ek]}</div>)}
          </div>
        </div>
      )}

      {/* Comments callout */}
      {candidate.commentsNotes && (
        <div style={{background:'var(--amber-l)',border:'1px solid var(--amber-m)',borderRadius:'var(--r-lg)',padding:'13px 18px',marginBottom:'18px'}}>
          <div style={{fontWeight:'800',color:'var(--amber)',fontSize:'11px',textTransform:'uppercase',letterSpacing:'.6px',marginBottom:'5px'}}>Notes</div>
          <div style={{fontSize:'13.5px',color:'var(--text2)',lineHeight:'1.7'}}>{candidate.commentsNotes}</div>
        </div>
      )}

      {/* Tabs */}
      <div className="tab-bar">
        {TABS.map(t => <button key={t.id} className={`tab-btn ${activeTab===t.id?'active':''}`} onClick={()=>setActiveTab(t.id)}>{t.label}</button>)}
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'18px'}}>
          <div>
            <CollapsibleSection title="Status & Availability" count={Object.entries(CANDIDATE_FIELDS).filter(([k,f])=>f.group==='status'&&candidate[k]).length}>
              <div className="detail-card">
                {Object.entries(CANDIDATE_FIELDS).filter(([,f])=>f.group==='status').map(([k,f])=>(
                  <div key={k} className="field-row">
                    <div className="field-key">{f.label}</div>
                    <div className="field-val"><FieldVal val={candidate[k]} field={f}/></div>
                  </div>
                ))}
              </div>
            </CollapsibleSection>
          </div>
          <div>
            <CollapsibleSection title="Basic Info">
              <div className="detail-card">
                {Object.entries(CANDIDATE_FIELDS).filter(([,f])=>f.group==='basic').map(([k,f])=>(
                  <div key={k} className="field-row">
                    <div className="field-key">{f.label}</div>
                    <div className="field-val"><FieldVal val={candidate[k]} field={f}/></div>
                  </div>
                ))}
              </div>
            </CollapsibleSection>
            <CollapsibleSection title="Rates & Compensation">
              <div className="detail-card">
                {Object.entries(CANDIDATE_FIELDS).filter(([,f])=>f.group==='rates').map(([k,f])=>(
                  <div key={k} className="field-row">
                    <div className="field-key">{f.label}</div>
                    <div className="field-val"><FieldVal val={candidate[k]} field={f}/></div>
                  </div>
                ))}
              </div>
            </CollapsibleSection>
          </div>
        </div>
      )}

      {/* Certifications Tab */}
      {activeTab === 'certs' && (
        <div className="detail-card">
          <div style={{padding:'12px 18px',borderBottom:'1px solid var(--border)',background:'var(--surface2)',fontSize:'13px',color:'var(--text3)',display:'flex',justifyContent:'space-between'}}>
            <span>{activeCerts.length} active certifications</span>
            {expired.filter(([k])=>CERT_PAIRS.find(p=>p[0]===k)).length>0 && (
              <span style={{color:'var(--red)',fontWeight:'600',display:'flex',alignItems:'center',gap:'4px'}}><AlertTriangle size={12}/> {expired.length} expired</span>
            )}
          </div>
          {CERT_PAIRS.map(([k, ek]) => (
            <div key={k} className="field-row" style={{background:candidate[k]?'transparent':'var(--surface2)',opacity:candidate[k]?1:.55}}>
              <div className="field-key" style={{display:'flex',alignItems:'center',gap:'8px'}}>
                <span style={{color:candidate[k]?'var(--green)':'var(--text4)',fontSize:'16px'}}>{candidate[k]?'✓':'○'}</span>
                {CANDIDATE_FIELDS[k]?.label}
              </div>
              <div className="field-val" style={{display:'flex',gap:'10px',alignItems:'center',flexWrap:'wrap'}}>
                {candidate[k] ? (
                  ek ? <ExpiryBadge expiry={candidate[ek]}/> : <span style={{fontSize:'12px',color:'var(--text4)'}}>No expiry</span>
                ) : (
                  <span style={{color:'var(--text4)',fontSize:'12px'}}>Not held</span>
                )}
                {candidate.apiOther && k === 'apiOther' && <span style={{fontSize:'12px',color:'var(--text2)'}}>{candidate.apiOther}</span>}
              </div>
            </div>
          ))}
          {candidate.otherCertification && (
            <div className="field-row">
              <div className="field-key"><span style={{color:'var(--green)',fontSize:'16px'}}>✓</span> Other</div>
              <div className="field-val">{candidate.otherCertification}</div>
            </div>
          )}
        </div>
      )}

      {/* Safety Tickets Tab */}
      {activeTab === 'safety' && (
        <div className="detail-card">
          <div style={{padding:'12px 18px',borderBottom:'1px solid var(--border)',background:'var(--surface2)',fontSize:'13px',color:'var(--text3)'}}>
            Safety ticket validity and expiry dates
          </div>
          {SAFETY_PAIRS.map(([k, ek, hasExpiry]) => (
            <div key={k} className="field-row" style={{opacity:candidate[k]?1:.5}}>
              <div className="field-key" style={{display:'flex',alignItems:'center',gap:'8px'}}>
                <span style={{color:candidate[k]?'var(--green)':'var(--text4)',fontSize:'16px'}}>{candidate[k]?'✓':'○'}</span>
                {CANDIDATE_FIELDS[k]?.label}
              </div>
              <div className="field-val">
                {candidate[k] ? (
                  ek && hasExpiry ? <ExpiryBadge expiry={candidate[ek]}/> : <span style={{fontSize:'12px',color:'var(--green)',fontWeight:'600'}}>Valid (no expiry)</span>
                ) : (
                  <span style={{color:'var(--text4)',fontSize:'12px'}}>Not held</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Trade Ratings Tab */}
      {activeTab === 'trade_ratings' && (
        <div>
          <div className="detail-card" style={{marginBottom:'18px'}}>
            <div style={{padding:'14px 18px',borderBottom:'1px solid var(--border)',background:'var(--surface2)',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
              <span style={{fontWeight:'700',fontSize:'14px',color:'var(--text)'}}>Product Category Ratings</span>
              {candidate.skillRating && <span style={{fontWeight:'800',fontSize:'18px',color:'var(--blue)'}}>{candidate.skillRating}/10 avg</span>}
            </div>
            {TRADE_RATING_KEYS.map(k => {
              const val = candidate[k]
              const pct = val ? Math.round(parseFloat(val)/10*100) : 0
              return (
                <div key={k} className="field-row">
                  <div className="field-key">{CANDIDATE_FIELDS[k]?.label}</div>
                  <div className="field-val" style={{display:'flex',alignItems:'center',gap:'12px'}}>
                    {val ? (
                      <>
                        <div style={{flex:1,height:'7px',background:'var(--bg)',borderRadius:'4px',overflow:'hidden',maxWidth:'180px'}}>
                          <div style={{height:'100%',width:`${pct}%`,background:pct>=80?'var(--green)':pct>=60?'var(--blue)':pct>=40?'var(--amber)':'var(--red)',borderRadius:'4px',transition:'width .5s'}}/>
                        </div>
                        <span style={{fontWeight:'800',color:'var(--text)',fontSize:'16px',minWidth:'30px'}}>{val}</span>
                        <span style={{color:'var(--text4)',fontSize:'12px'}}>/10</span>
                      </>
                    ) : <span style={{color:'var(--text4)',fontSize:'13px'}}>Not rated</span>}
                  </div>
                </div>
              )
            })}
          </div>
          <div className="detail-card">
            <div style={{padding:'14px 18px',borderBottom:'1px solid var(--border)',background:'var(--surface2)',fontWeight:'700',fontSize:'14px',color:'var(--text)'}}>Assessment Ratings</div>
            {['attitude','technicalAbilities','softSkillsAbility'].map(k => {
              const val = candidate[k]; const pct = val ? Math.round(parseFloat(val)/10*100) : 0
              return (
                <div key={k} className="field-row">
                  <div className="field-key">{CANDIDATE_FIELDS[k]?.label}</div>
                  <div className="field-val" style={{display:'flex',alignItems:'center',gap:'12px'}}>
                    {val ? (
                      <>
                        <div style={{flex:1,height:'7px',background:'var(--bg)',borderRadius:'4px',overflow:'hidden',maxWidth:'180px'}}>
                          <div style={{height:'100%',width:`${pct}%`,background:pct>=80?'var(--green)':pct>=60?'var(--blue)':pct>=40?'var(--amber)':'var(--red)',borderRadius:'4px'}}/>
                        </div>
                        <span style={{fontWeight:'800',color:'var(--text)',fontSize:'16px',minWidth:'30px'}}>{val}</span>
                      </>
                    ) : <span style={{color:'var(--text4)',fontSize:'13px'}}>Not rated</span>}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Full Details Tab */}
      {activeTab === 'details' && (
        <div>
          {Object.entries(FIELD_GROUPS).filter(([gk])=>!['certs','safety','tradeRatings','ratings','documents'].includes(gk)).map(([gk, gl]) => {
            const fields = Object.entries(CANDIDATE_FIELDS).filter(([,f]) => f.group === gk && !f.readOnly)
            const filledCount = fields.filter(([k]) => candidate[k] !== undefined && candidate[k] !== '' && candidate[k] !== false && candidate[k] !== null).length
            if (!fields.length) return null
            return (
              <CollapsibleSection key={gk} title={gl} count={filledCount} defaultOpen={gk==='basic'||gk==='discipline'}>
                <div className="detail-card">
                  {fields.map(([k,f]) => (
                    <div key={k} className="field-row">
                      <div className="field-key">{f.label}</div>
                      <div className="field-val"><FieldVal val={candidate[k]} field={f}/></div>
                    </div>
                  ))}
                </div>
              </CollapsibleSection>
            )
          })}
        </div>
      )}

      {/* Documents Tab */}
      {activeTab === 'documents' && (
        <div className="detail-card">
          <div style={{padding:'12px 18px',borderBottom:'1px solid var(--border)',background:'var(--surface2)',fontSize:'13px',color:'var(--text3)'}}>Files, documents, and compliance records</div>
          {Object.entries(CANDIDATE_FIELDS).filter(([,f])=>f.group==='documents').map(([k,f]) => (
            <div key={k} className="field-row">
              <div className="field-key">{f.label}</div>
              <div className="field-val">
                {f.type === 'boolean' ? <FieldVal val={candidate[k]} field={f}/> :
                 f.type === 'date' ? <ExpiryBadge expiry={candidate[k]}/> :
                 candidate[k] ? (
                   <div style={{display:'flex',alignItems:'center',gap:'8px'}}>
                     <FileText size={14} color="var(--blue)"/>
                     <span style={{color:'var(--blue)',fontWeight:'500'}}>{candidate[k]}</span>
                   </div>
                 ) : <span style={{color:'var(--text4)'}}>—</span>}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* History panel */}
      {showHistory && (
        <div className="history-panel">
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'14px'}}>
            <h3 style={{fontSize:'15px',fontWeight:'700',color:'var(--text)',margin:0}}>Change History</h3>
            <button className="btn-icon" onClick={() => setShowHistory(false)}><XCircle size={16}/></button>
          </div>
          {history.length === 0
            ? <p style={{color:'var(--text3)',textAlign:'center',padding:'20px',fontSize:'13px'}}>No history recorded</p>
            : <div style={{display:'flex',flexDirection:'column',gap:'7px'}}>
                {history.map((h, i) => (
                  <div key={h.id || i} className="history-item">
                    <span style={{fontWeight:'700',fontSize:'11px',color:ACTION_COLOR[h.action]||'var(--text3)',textTransform:'uppercase',letterSpacing:'.4px',minWidth:'90px'}}>{h.action}</span>
                    <span style={{color:'var(--text3)',fontSize:'12px',flex:1}}>{new Date(h.createdAt||h.created_at||'').toLocaleString()}</span>
                    <span style={{color:'var(--text2)',fontSize:'12px',fontWeight:'500'}}>{h.user_id||h.userId}</span>
                    {can('admin') && h.action !== 'CREATE' && (h.old_data||h.oldData) && (
                      <button className="btn btn-ghost" style={{padding:'3px 9px',fontSize:'12px',gap:'4px'}} onClick={() => handleRevert(h)}>
                        <RotateCcw size={12}/> Revert
                      </button>
                    )}
                  </div>
                ))}
              </div>
          }
        </div>
      )}

      {showEdit && <CandidateModal candidate={candidate} onClose={() => { setShowEdit(false); load() }}/>}
    </div>
  )
}
