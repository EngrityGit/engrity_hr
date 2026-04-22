import { useState, useCallback } from 'react'
import { X, ChevronRight, Save } from 'lucide-react'
import { db } from '../lib/db'
import { useAuth } from '../contexts/AuthContext'
import { useAudit } from '../contexts/AuditContext'
import { CANDIDATE_FIELDS, FIELD_GROUPS, calcOverallRating, POSITION_OPTIONS } from '../contexts/DataContext'

// Date Picker helper
function DatePicker({ value, onChange }) {
  return (
    <input type="date" value={value||''} onChange={e=>onChange(e.target.value)}
      style={{background:'var(--bg)',border:'1px solid var(--border2)',borderRadius:'var(--r-sm)',padding:'8px 12px',color:'var(--text)',fontSize:'13.5px',outline:'none',cursor:'pointer',transition:'border-color .15s'}}
      onFocus={e=>e.target.style.borderColor='var(--blue)'}
      onBlur={e=>e.target.style.borderColor='var(--border2)'}/>
  )
}

// Cert row with expiry
function CertRow({ certKey, form, set }) {
  const f = CANDIDATE_FIELDS[certKey]
  const expiryKey = certKey + 'Expiry'
  const hasExpiry = CANDIDATE_FIELDS[expiryKey]
  return (
    <div style={{display:'flex',alignItems:'center',gap:'12px',padding:'8px 0',borderBottom:'1px solid var(--border)'}}>
      <label style={{display:'flex',alignItems:'center',gap:'8px',cursor:'pointer',flex:1}}>
        <div style={{width:'20px',height:'20px',borderRadius:'5px',border:`2px solid ${form[certKey]?'var(--blue)':'var(--border2)'}`,background:form[certKey]?'var(--blue)':'transparent',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0,transition:'all .1s',cursor:'pointer'}} onClick={()=>set(certKey,!form[certKey])}>
          {form[certKey]&&<svg width="11" height="8" viewBox="0 0 11 8" fill="none"><path d="M1 3.5L4 6.5L10 1" stroke="white" strokeWidth="2" strokeLinecap="round"/></svg>}
        </div>
        <span style={{fontSize:'13.5px',color:form[certKey]?'var(--text)':'var(--text3)',fontWeight:form[certKey]?'600':'400'}}>{f?.label}</span>
      </label>
      {hasExpiry && (
        <div style={{display:'flex',alignItems:'center',gap:'6px'}}>
          <span style={{fontSize:'11px',color:'var(--text4)',whiteSpace:'nowrap'}}>Expiry</span>
          {form[certKey] ? (
            <DatePicker value={form[expiryKey]} onChange={v=>set(expiryKey,v)}/>
          ) : (
            <span style={{fontSize:'12px',color:'var(--text4)',width:'130px',textAlign:'center'}}>—</span>
          )}
        </div>
      )}
    </div>
  )
}

export default function CandidateModal({ candidate, onClose }) {
  const { currentUser } = useAuth()
  const { log } = useAudit()
  const [form, setForm] = useState(candidate ? {...candidate} : { lastUpdated: new Date().toISOString().split('T')[0] })
  const [activeGroup, setActiveGroup] = useState('basic')
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const set = useCallback((k, v) => setForm(p => ({...p, [k]: v})), [])

  const validate = () => {
    const e = {}
    if (!form.first_name?.trim()) e.first_name = 'Required'
    if (!form.last_name?.trim()) e.last_name = 'Required'
    setErrors(e); return !Object.keys(e).length
  }

  const handleSave = async () => {
    if (!validate()) return
    setSaving(true)
    try {
      // Auto-calculate skill rating
      const skillRating = calcOverallRating(form)
      const finalForm = skillRating !== null ? {...form, skillRating} : form

      if (candidate) {
        await db.candidates.update(candidate.id, finalForm)
        await db.history.add(candidate.id, 'UPDATE', candidate, finalForm, currentUser.id)
        log('UPDATE', `Updated ${form.firstName} ${form.lastName}`, currentUser.id, currentUser.name)
      } else {
        const c = await db.candidates.create(finalForm)
        const cid = (c && c.id) || finalForm.id
        if (cid) await db.history.add(cid, 'CREATE', null, c||finalForm, currentUser.id)
        log('CREATE', `Added ${form.firstName} ${form.lastName}`, currentUser.id, currentUser.name)
      }
      onClose()
    } catch(e) { console.error(e); setSaving(false) }
  }

  const inputSt = (hasErr) => ({
    width:'100%', background:'var(--bg)', border:`1px solid ${hasErr?'var(--red)':'var(--border2)'}`,
    borderRadius:'var(--r-sm)', padding:'9px 12px', color:'var(--text)', fontSize:'13.5px',
    outline:'none', boxSizing:'border-box', transition:'border-color .15s',
  })

  const groups = Object.entries(FIELD_GROUPS)
  const curGroupFields = Object.entries(CANDIDATE_FIELDS).filter(([,f]) => f.group === activeGroup)
  const isCertsGroup = activeGroup === 'certs'
  const isSafetyGroup = activeGroup === 'safety'

  // For cert/safety groups — show cert rows with expiry
  const certBoolFields = curGroupFields.filter(([,f]) => f.type === 'boolean' && f.hasExpiry)
  const certBoolNoExpiry = curGroupFields.filter(([,f]) => f.type === 'boolean' && !f.hasExpiry)
  const otherFields = curGroupFields.filter(([,f]) => f.type !== 'boolean' && !Object.keys(CANDIDATE_FIELDS).some(k2 => k2 !== Object.entries(CANDIDATE_FIELDS).find(([k,v])=>v===f)?.[0] && k2.endsWith('Expiry')))

  return (
    <div style={{position:'fixed',inset:0,background:'rgba(15,23,42,.5)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:1000,padding:'20px',backdropFilter:'blur(3px)'}}>
      <div style={{background:'var(--surface)',border:'1px solid var(--border)',borderRadius:'22px',width:'100%',maxWidth:'980px',maxHeight:'90vh',display:'flex',flexDirection:'column',boxShadow:'var(--sh-lg)'}}>
        {/* Header */}
        <div style={{padding:'20px 26px',borderBottom:'1px solid var(--border)',display:'flex',justifyContent:'space-between',alignItems:'center',background:'var(--surface2)',borderRadius:'22px 22px 0 0',flexShrink:0}}>
          <div>
            <h2 style={{color:'var(--text)',margin:'0 0 2px',fontSize:'19px',fontWeight:'800'}}>{candidate?`Edit — ${candidate.firstName} ${candidate.lastName}`:'Add New Candidate'}</h2>
            <p style={{color:'var(--text3)',margin:0,fontSize:'12.5px'}}>{FIELD_GROUPS[activeGroup]} · Use the sidebar to navigate sections</p>
          </div>
          <button onClick={onClose} style={{background:'none',border:'1px solid var(--border)',borderRadius:'8px',color:'var(--text3)',cursor:'pointer',padding:'7px 10px',display:'flex'}}><X size={16}/></button>
        </div>

        {/* Body — sidebar + content */}
        <div style={{display:'flex',flex:1,overflow:'hidden',minHeight:0}}>
          {/* Vertical section navigator */}
          <div style={{width:'190px',flexShrink:0,borderRight:'1px solid var(--border)',background:'var(--surface2)',overflowY:'auto',padding:'10px 8px'}}>
            {groups.map(([gk, gl]) => {
              const count = Object.entries(CANDIDATE_FIELDS).filter(([k,f])=>f.group===gk&&form[k]!==undefined&&form[k]!==''&&form[k]!==false&&form[k]!==null).length
              return (
                <button key={gk} onClick={()=>setActiveGroup(gk)}
                  style={{width:'100%',padding:'9px 12px',background:activeGroup===gk?'var(--blue-l)':'transparent',border:`1px solid ${activeGroup===gk?'var(--blue-m)':'transparent'}`,borderRadius:'9px',color:activeGroup===gk?'var(--blue)':'var(--text3)',cursor:'pointer',fontSize:'13px',fontWeight:activeGroup===gk?'700':'500',textAlign:'left',display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'2px',transition:'all .15s'}}>
                  <span>{gl}</span>
                  {count>0&&<span style={{background:activeGroup===gk?'var(--blue)':'var(--border2)',color:activeGroup===gk?'#fff':'var(--text3)',fontSize:'10px',fontWeight:'800',padding:'1px 6px',borderRadius:'9px',minWidth:'18px',textAlign:'center'}}>{count}</span>}
                </button>
              )
            })}
          </div>

          {/* Form content */}
          <div style={{flex:1,overflowY:'auto',padding:'22px 28px'}}>
            {/* Cert/Safety groups get special layout */}
            {(isCertsGroup || isSafetyGroup) ? (
              <div>
                {(isSafetyGroup ? curGroupFields : certBoolNoExpiry).filter(([,f])=>f.type==='boolean'&&!f.hasExpiry).map(([k,f]) => (
                  <label key={k} style={{display:'flex',alignItems:'center',gap:'9px',cursor:'pointer',padding:'8px 0',borderBottom:'1px solid var(--border)',fontSize:'13.5px',color:form[k]?'var(--text)':'var(--text3)',fontWeight:form[k]?'600':'400'}}>
                    <div style={{width:'20px',height:'20px',borderRadius:'5px',border:`2px solid ${form[k]?'var(--blue)':'var(--border2)'}`,background:form[k]?'var(--blue)':'transparent',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0,cursor:'pointer',transition:'all .1s'}} onClick={()=>set(k,!form[k])}>
                      {form[k]&&<svg width="11" height="8" viewBox="0 0 11 8" fill="none"><path d="M1 3.5L4 6.5L10 1" stroke="white" strokeWidth="2" strokeLinecap="round"/></svg>}
                    </div>
                    {f.label}
                  </label>
                ))}
                {/* Certs with expiry */}
                {(isSafetyGroup ? curGroupFields : certBoolFields).filter(([,f])=>f.type==='boolean'&&f.hasExpiry).map(([k]) => (
                  <CertRow key={k} certKey={k} form={form} set={set}/>
                ))}
                {/* Text fields in cert groups */}
                {curGroupFields.filter(([,f])=>f.type==='text'||f.type==='boolean'&&!f.hasExpiry).filter(([k,f])=>f.type==='text'&&!k.endsWith('Expiry')).map(([k,f]) => (
                  <div key={k} style={{marginTop:'14px'}}>
                    <label className="form-label">{f.label}</label>
                    <input type="text" value={form[k]||''} onChange={e=>set(k,e.target.value)} style={inputSt(false)}
                      onFocus={e=>e.target.style.borderColor='var(--blue)'} onBlur={e=>e.target.style.borderColor='var(--border2)'}/>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'18px'}}>
                {curGroupFields.filter(([,f])=>!f.readOnly).map(([k,f]) => (
                  <div key={k} style={{gridColumn:(f.type==='textarea')?'1/-1':'auto'}}>
                    <label className="form-label">{f.label}{f.required&&<span style={{color:'var(--red)',marginLeft:'2px'}}>*</span>}</label>

                    {f.type==='boolean' ? (
                      <div style={{display:'flex',gap:'7px',marginTop:'4px'}}>
                        {[true,false,''].map((v,i) => (
                          <button key={i} onClick={()=>set(k,v===true?true:v===false?false:'')}
                            style={{padding:'7px 14px',borderRadius:'7px',border:`1px solid ${form[k]===v?(v===true?'var(--green)':v===false?'var(--red)':'var(--border)'):'var(--border2)'}`,background:form[k]===v?(v===true?'var(--green-l)':v===false?'var(--red-l)':'var(--bg)'):'var(--bg)',color:form[k]===v?(v===true?'var(--green)':v===false?'var(--red)':'var(--text2)'):'var(--text3)',cursor:'pointer',fontSize:'12.5px',fontWeight:'600',transition:'all .1s'}}>
                            {v===true?'Yes':v===false?'No':'N/A'}
                          </button>
                        ))}
                      </div>
                    ) : f.type==='date' ? (
                      <DatePicker value={form[k]} onChange={v=>set(k,v)}/>
                    ) : f.type==='position' ? (
                      <div style={{position:'relative',marginTop:'4px'}}>
                        <input list={`positions_${k}`} value={form[k]||''} onChange={e=>set(k,e.target.value)}
                          style={inputSt(errors[k])} placeholder="Select or type position…"
                          onFocus={e=>e.target.style.borderColor='var(--blue)'}
                          onBlur={e=>e.target.style.borderColor=errors[k]?'var(--red)':'var(--border2)'}/>
                        <datalist id={`positions_${k}`}>{POSITION_OPTIONS.map(p=><option key={p} value={p}/>)}</datalist>
                      </div>
                    ) : f.type==='select' ? (
                      <select value={form[k]||''} onChange={e=>set(k,e.target.value)}
                        style={{...inputSt(errors[k]),marginTop:'4px',cursor:'pointer'}}>
                        {f.options.map(o=><option key={o} value={o}>{o||'Select…'}</option>)}
                      </select>
                    ) : f.type==='textarea' ? (
                      <textarea value={form[k]||''} onChange={e=>set(k,e.target.value)} rows={3}
                        style={{...inputSt(false),marginTop:'4px',resize:'vertical'}}
                        onFocus={e=>e.target.style.borderColor='var(--blue)'}
                        onBlur={e=>e.target.style.borderColor='var(--border2)'}/>
                    ) : f.type==='number' ? (
                      <input type="number" value={form[k]||''} onChange={e=>set(k,e.target.value)} min="0" max="10" step="0.5"
                        style={{...inputSt(false),marginTop:'4px'}}
                        onFocus={e=>e.target.style.borderColor='var(--blue)'}
                        onBlur={e=>e.target.style.borderColor='var(--border2)'}/>
                    ) : (
                      <input type={f.type==='email'?'email':'text'} value={form[k]||''} onChange={e=>set(k,e.target.value)}
                        style={{...inputSt(errors[k]),marginTop:'4px'}}
                        onFocus={e=>e.target.style.borderColor='var(--blue)'}
                        onBlur={e=>e.target.style.borderColor=errors[k]?'var(--red)':'var(--border2)'}/>
                    )}
                    {errors[k]&&<span style={{color:'var(--red)',fontSize:'11px',marginTop:'2px',display:'block'}}>{errors[k]}</span>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div style={{padding:'16px 26px',borderTop:'1px solid var(--border)',display:'flex',justifyContent:'space-between',alignItems:'center',background:'var(--surface2)',borderRadius:'0 0 22px 22px',flexShrink:0}}>
          <div style={{fontSize:'12px',color:'var(--text4)'}}>
            {candidate ? `Last updated: ${candidate.lastUpdated||'—'}` : 'New candidate'}
          </div>
          <div style={{display:'flex',gap:'9px'}}>
            <button onClick={onClose} className="btn btn-secondary">Cancel</button>
            <button onClick={handleSave} disabled={saving} className="btn btn-primary">
              {saving?<><span className="spinner" style={{borderColor:'rgba(255,255,255,.3)',borderTopColor:'#fff'}}/>Saving…</>:<><Save size={14}/>{candidate?'Save Changes':'Add Candidate'}</>}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
