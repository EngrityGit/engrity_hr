import { useState, useEffect, useCallback, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Search, SlidersHorizontal, Columns, Download, Upload, Plus, Eye, Pencil, Trash2, ClipboardList, X, ChevronUp, ChevronDown, Check } from 'lucide-react'
import { db } from '../lib/db'
import { useAuth } from '../contexts/AuthContext'
import { useAudit } from '../contexts/AuditContext'
import { CANDIDATE_FIELDS, FIELD_GROUPS, DEFAULT_COLUMNS, calcOverallRating } from '../contexts/DataContext'
import CandidateModal from '../components/CandidateModal'
import BulkEditModal from '../components/BulkEditModal'
import ImportModal from '../components/ImportModal'
import './Pages.css'

const SORT_FIELDS = ['firstName','lastName','location','position','technicalScreening','lastUpdated','priority','availableYesNo','contractorEmployee']

// Priority color helper
function priorityColor(p) {
  if(p==='1') return 'var(--red)'
  if(p==='2') return 'var(--amber)'
  if(p==='3') return 'var(--red)' // P3 = red as requested
  return 'var(--text3)'
}
function priorityBg(p) {
  if(p==='1') return 'var(--red-l)'
  if(p==='2') return 'var(--amber-l)'
  if(p==='3') return 'var(--red-l)'
  return 'var(--bg)'
}

function CellValue({ col, val, candidateId, onQuickEdit }) {
  const [editing, setEditing] = useState(false)
  const [editVal, setEditVal] = useState(val)
  const field = CANDIDATE_FIELDS[col]

  if (val===undefined||val===null||val==='') {
    if (col === 'commentsNotes') return <span style={{color:'var(--text4)',fontStyle:'italic',fontSize:'12px'}}>—</span>
    return <span style={{color:'var(--text4)'}}>—</span>
  }

  if (col==='availableYesNo') {
    const y = val==='Yes'||val===true
    const h = val==='Currently Hired'
    return <span className={`pill ${y?'pill-green':h?'pill-teal':'pill-red'}`} style={{fontSize:'11px'}}>{val}</span>
  }
  if (col==='technicalScreening') {
    const m={Completed:'pill-green','Not Completed':'pill-red',Cancelled:'pill-red',Partial:'pill-amber',Ready:'pill-blue','Left Message to Screen':'pill-amber','Will Call for Screening':'pill-amber'}
    return <span className={`pill ${m[val]||'pill-gray'}`} style={{fontSize:'11px'}}>{val}</span>
  }
  if (col==='priority') {
    return <span style={{color:priorityColor(val),fontWeight:'800',fontSize:'12px',background:priorityBg(val),padding:'2px 9px',borderRadius:'10px',border:`1px solid ${priorityColor(val)}33`}}>P{val}</span>
  }
  if (col==='contractorEmployee') {
    const m={Contractor:'pill-blue',Employee:'pill-purple',Both:'pill-teal'}
    return <span className={`pill ${m[val]||'pill-gray'}`} style={{fontSize:'11px'}}>{val}</span>
  }
  if (typeof val==='boolean') return <span style={{color:val?'var(--green)':'var(--text4)',fontWeight:'600'}}>{val?'✓':'—'}</span>

  if (col==='commentsNotes') {
    const s = String(val)
    return <span style={{fontSize:'12px',color:'var(--text2)',maxWidth:'200px',display:'block',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}} title={s}>{s}</span>
  }

  const s = String(val)
  return <span title={s.length>32?s:''}>{s.length>32?s.slice(0,32)+'…':s}</span>
}

// Multi-select filter chip component
function FilterChips({ label, options, selected, onChange }) {
  const [open, setOpen] = useState(false)
  const ref = useRef()
  useEffect(() => {
    const handler = (e) => { if(ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const toggle = (val) => {
    if (selected.includes(val)) onChange(selected.filter(x=>x!==val))
    else onChange([...selected, val])
  }

  return (
    <div ref={ref} style={{position:'relative'}}>
      <button onClick={()=>setOpen(!open)} style={{
        padding:'7px 12px',background:'var(--surface)',border:`1px solid ${selected.length?'var(--blue)':'var(--border2)'}`,borderRadius:'var(--r-md)',fontSize:'13px',fontWeight:selected.length?'700':'500',color:selected.length?'var(--blue)':'var(--text2)',cursor:'pointer',display:'flex',alignItems:'center',gap:'6px',boxShadow:'var(--sh-sm)',transition:'all .15s'
      }}>
        {label}
        {selected.length>0 && <span style={{background:'var(--blue)',color:'#fff',borderRadius:'10px',fontSize:'10px',fontWeight:'800',padding:'1px 6px',minWidth:'18px',textAlign:'center'}}>{selected.length}</span>}
        <ChevronDown size={12} style={{opacity:.6}}/>
      </button>
      {open && (
        <div style={{position:'absolute',top:'calc(100% + 6px)',left:0,zIndex:200,background:'var(--surface)',border:'1px solid var(--border)',borderRadius:'var(--r-lg)',boxShadow:'var(--sh-lg)',minWidth:'200px',padding:'8px',maxHeight:'280px',overflowY:'auto'}}>
          {selected.length>0 && (
            <button onClick={()=>onChange([])} style={{width:'100%',padding:'6px 10px',background:'none',border:'none',color:'var(--red)',fontSize:'12px',fontWeight:'600',cursor:'pointer',textAlign:'left',borderRadius:'6px',marginBottom:'4px'}}>
              Clear all
            </button>
          )}
          {options.filter(o=>o).map(opt => (
            <label key={opt} style={{display:'flex',alignItems:'center',gap:'8px',padding:'7px 10px',borderRadius:'7px',cursor:'pointer',fontSize:'13.5px',color:'var(--text2)',transition:'background .1s'}}
              onMouseEnter={e=>e.currentTarget.style.background='var(--bg)'}
              onMouseLeave={e=>e.currentTarget.style.background='transparent'}>
              <div style={{width:'16px',height:'16px',borderRadius:'4px',border:`2px solid ${selected.includes(opt)?'var(--blue)':'var(--border2)'}`,background:selected.includes(opt)?'var(--blue)':'transparent',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0,transition:'all .1s'}}>
                {selected.includes(opt) && <Check size={10} color="#fff" strokeWidth={3}/>}
              </div>
              <input type="checkbox" checked={selected.includes(opt)} onChange={()=>toggle(opt)} style={{display:'none'}}/>
              <span style={{fontWeight:selected.includes(opt)?'600':'400'}}>{opt}</span>
            </label>
          ))}
        </div>
      )}
    </div>
  )
}

export default function Candidates() {
  const { currentUser, can } = useAuth()
  const { log } = useAudit()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const [rows, setRows] = useState([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const PAGE_SIZE = 50

  const [search, setSearch] = useState(searchParams.get('q')||'')
  // Multi-select filters
  const [fScreening, setFScreening] = useState(searchParams.get('screening')?[searchParams.get('screening')]:[])
  const [fAvailable, setFAvailable] = useState(searchParams.get('available')?[searchParams.get('available')]:[])
  const [fPriority, setFPriority] = useState(searchParams.get('priority')?[searchParams.get('priority')]:[])
  const [fType, setFType] = useState([])
  const [fLocation, setFLocation] = useState('')
  const [fPosition, setFPosition] = useState(searchParams.get('position')||'')
  const [fCerts, setFCerts] = useState([]) // active cert boolean keys
  const [showFilters, setShowFilters] = useState(false)
  const [sort, setSort] = useState({field:'lastUpdated',dir:'desc'})
  const [selected, setSelected] = useState([])
  const [cols, setCols] = useState(() => {
    try { return JSON.parse(localStorage.getItem('hrm_cols')||'null') || DEFAULT_COLUMNS } catch { return DEFAULT_COLUMNS }
  })
  const [showColPicker, setShowColPicker] = useState(false)
  const [showModal, setShowModal] = useState(searchParams.get('new')==='1')
  const [editCandidate, setEditCandidate] = useState(null)
  const [showBulk, setShowBulk] = useState(false)
  const [showImport, setShowImport] = useState(searchParams.get('import')==='1')
  const searchTimer = useRef(null)

  const saveCols = (c) => { setCols(c); localStorage.setItem('hrm_cols', JSON.stringify(c)) }

  const buildFilters = () => {
    const f = {}
    if(fLocation) f.location = fLocation
    if(fPosition) f.position = fPosition
    fCerts.forEach(k => { f[k] = true })
    return f
  }

  const load = useCallback(async (pg=1) => {
    setLoading(true)
    try {
      const baseFilters = buildFilters()
      // For multi-select, we filter client-side on local store
      const { data, count } = await db.candidates.search(search, baseFilters, sort, pg, PAGE_SIZE)
      // Apply multi-select filters
      let filtered = data
      if(fScreening.length) filtered = filtered.filter(c => fScreening.includes(c.technicalScreening))
      if(fAvailable.length) filtered = filtered.filter(c => fAvailable.some(v => v==='Yes'?(c.availableYesNo==='Yes'||c.availableYesNo===true):v==='No'?(c.availableYesNo==='No'||c.availableYesNo===false):c.availableYesNo===v))
      if(fPriority.length) filtered = filtered.filter(c => fPriority.includes(c.priority) || fPriority.includes(c.priority+'') || (c.priority==null && fPriority.includes('')))
      if(fType.length) filtered = filtered.filter(c => fType.includes(c.contractorEmployee))
      // Auto-calc skillRating
      filtered = filtered.map(c => ({...c, skillRating: calcOverallRating(c) ?? c.skillRating}))
      setRows(filtered)
      setTotal(fScreening.length||fAvailable.length||fPriority.length||fType.length ? filtered.length : count)
      setPage(pg)
    } catch(e){console.error(e)} finally {setLoading(false)}
  }, [search, fScreening, fAvailable, fPriority, fType, fLocation, fPosition, fCerts, sort])

  useEffect(() => {
    clearTimeout(searchTimer.current)
    searchTimer.current = setTimeout(() => load(1), search?300:0)
  }, [load])

  const handleSort = (field) => setSort(s => s.field===field?{...s,dir:s.dir==='asc'?'desc':'asc'}:{field,dir:'asc'})
  const toggleSelect = (id) => setSelected(p => p.includes(id)?p.filter(x=>x!==id):[...p,id])
  const selectAll = () => setSelected(selected.length===rows.length?[]:rows.map(r=>r.id))

  const handleDelete = async (id, e) => {
    e.stopPropagation()
    if(!window.confirm('Delete this candidate? (Can be recovered from Deleted Candidates)')) return
    // Soft-delete: mark as deleted
    await db.candidates.update(id, { deleted: true, deletedAt: new Date().toISOString(), deletedBy: currentUser.id })
    log('DELETE',`Soft-deleted ${id}`,currentUser.id,currentUser.name)
    load(page)
  }

  const handleBulkDelete = async () => {
    if(!window.confirm(`Move ${selected.length} candidates to Deleted? They can be recovered.`)) return
    await Promise.all(selected.map(id => db.candidates.update(id, { deleted: true, deletedAt: new Date().toISOString(), deletedBy: currentUser.id })))
    log('BULK_DELETE',`Soft-deleted ${selected.length}`,currentUser.id,currentUser.name)
    setSelected([]); load(1)
  }

  const exportCSV = async () => {
    const exportRows = selected.length ? rows.filter(r=>selected.includes(r.id)) : rows
    const hdrs = Object.keys(CANDIDATE_FIELDS)
    const csv = [hdrs.join(','), ...exportRows.map(r=>hdrs.map(h=>JSON.stringify(r[h]??'')).join(','))].join('\n')
    const a=document.createElement('a'); a.href='data:text/csv;charset=utf-8,'+encodeURIComponent(csv)
    a.download=`candidates_${new Date().toISOString().split('T')[0]}.csv`; a.click()
    log('EXPORT',`Exported ${exportRows.length}`,currentUser.id,currentUser.name)
  }

  const totalPages = Math.ceil(total/PAGE_SIZE)
  const activeFilterCount = fScreening.length+fAvailable.length+fPriority.length+fType.length+(fLocation?1:0)+(fPosition?1:0)+fCerts.length+(search?1:0)
  const clearAllFilters = () => { setFScreening([]); setFAvailable([]); setFPriority([]); setFType([]); setFLocation(''); setFPosition(''); setFCerts([]); setSearch('') }

  const CERT_QUICK = [['cwb1','CWB 1'],['cwb2','CWB 2'],['cwb3','CWB 3'],['api510','API 510'],['api570','API 570'],['api1169','API 1169'],['nace1','NACE 1'],['csaZ662','CSA Z662'],['ndtNde','NDT/NDE'],['qc','QC'],['coating','Coating'],['eAndI','E&I']]

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Candidates <span style={{fontSize:'15px',fontWeight:'500',color:'var(--text3)'}}>{total.toLocaleString()} total</span></h1>
        </div>
        <div className="header-actions">
          {can('bulk')&&selected.length>0&&<>
            <button className="btn btn-secondary" onClick={()=>setShowBulk(true)}><Pencil size={14}/> Edit {selected.length}</button>
            <button className="btn btn-danger" onClick={handleBulkDelete}><Trash2 size={14}/> Delete {selected.length}</button>
          </>}
          {can('bulk')&&<button className="btn btn-secondary" onClick={()=>setShowImport(true)}><Upload size={14}/> Import</button>}
          {can('export')&&<button className="btn btn-secondary" onClick={exportCSV}><Download size={14}/> Export{selected.length>0?` (${selected.length})`:''}</button>}
          {can('write')&&<button className="btn btn-primary" onClick={()=>{setEditCandidate(null);setShowModal(true)}}><Plus size={14}/> Add Candidate</button>}
        </div>
      </div>

      {/* Search + filter chips */}
      <div className="toolbar" style={{gap:'8px',flexWrap:'wrap'}}>
        <div className="search-wrap" style={{minWidth:'280px',flex:'1'}}>
          <span className="search-icon"><Search size={15}/></span>
          <input className="search-input" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search name, email, phone, position, location, notes…"/>
          {search&&<button className="search-clear" onClick={()=>setSearch('')}><X size={14}/></button>}
        </div>

        <FilterChips label="Screening" options={['Completed','Partial','Not Completed','Cancelled','Left Message to Screen','Will Call for Screening','Ready']} selected={fScreening} onChange={setFScreening}/>
        <FilterChips label="Available" options={['Yes','No','Currently Hired']} selected={fAvailable} onChange={setFAvailable}/>
        <FilterChips label="Priority" options={['1','2','3']} selected={fPriority} onChange={v=>setFPriority(v)}/>
        <FilterChips label="Type" options={['Contractor','Employee','Both']} selected={fType} onChange={setFType}/>

        <button className={`btn btn-secondary ${showFilters?'active':''}`} onClick={()=>setShowFilters(!showFilters)}>
          <SlidersHorizontal size={14}/> More{activeFilterCount>0&&<span className="badge">{activeFilterCount}</span>}
        </button>
        <button className={`btn btn-secondary ${showColPicker?'active':''}`} onClick={()=>setShowColPicker(!showColPicker)}>
          <Columns size={14}/> Columns
        </button>
        {activeFilterCount>0&&<button className="btn btn-ghost" onClick={clearAllFilters}><X size={14}/> Clear</button>}
      </div>

      {/* Extended filters panel */}
      {showFilters && (
        <div className="filters-panel">
          <div className="filter-group">
            <label className="filter-label">Location</label>
            <input className="filter-input" value={fLocation} onChange={e=>setFLocation(e.target.value)} placeholder="Edmonton…"/>
          </div>
          <div className="filter-group">
            <label className="filter-label">Position</label>
            <input className="filter-input" value={fPosition} onChange={e=>setFPosition(e.target.value)} placeholder="QC Inspector…"/>
          </div>
          <div style={{gridColumn:'1/-1'}}>
            <div className="filter-label" style={{marginBottom:'8px'}}>Certifications & Skills</div>
            <div style={{display:'flex',flexWrap:'wrap',gap:'6px'}}>
              {CERT_QUICK.map(([k,l]) => (
                <button key={k} onClick={()=>setFCerts(p=>p.includes(k)?p.filter(x=>x!==k):[...p,k])}
                  style={{padding:'5px 13px',borderRadius:'20px',border:`1px solid ${fCerts.includes(k)?'var(--blue)':'var(--border2)'}`,background:fCerts.includes(k)?'var(--blue-l)':'var(--bg)',color:fCerts.includes(k)?'var(--blue)':'var(--text2)',fontSize:'12.5px',fontWeight:fCerts.includes(k)?'700':'500',cursor:'pointer',transition:'all .1s',display:'flex',alignItems:'center',gap:'5px'}}>
                  {fCerts.includes(k)&&<Check size={10} strokeWidth={3}/>}{l}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Column picker */}
      {showColPicker && (
        <div className="card card-sm" style={{marginBottom:'14px'}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'12px'}}>
            <span style={{fontWeight:'700',fontSize:'14px',color:'var(--text)'}}>Visible Columns</span>
            <div style={{display:'flex',gap:'8px'}}>
              <button className="btn btn-ghost" style={{fontSize:'12px',padding:'4px 9px'}} onClick={()=>saveCols(DEFAULT_COLUMNS)}>Reset Defaults</button>
              <button className="btn-icon" onClick={()=>setShowColPicker(false)}><X size={15}/></button>
            </div>
          </div>
          {Object.entries(FIELD_GROUPS).map(([gk, gl]) => {
            const gFields = Object.entries(CANDIDATE_FIELDS).filter(([,f])=>f.group===gk&&f.type!=='date'||false)
            if(!gFields.length) return null
            // Only show displayable fields
            const displayable = Object.entries(CANDIDATE_FIELDS).filter(([,f])=>f.group===gk&&f.type!=='date')
            if(!displayable.length) return null
            return (
              <div key={gk} style={{marginBottom:'12px'}}>
                <div style={{fontSize:'11px',fontWeight:'800',color:'var(--text3)',textTransform:'uppercase',letterSpacing:'.6px',marginBottom:'6px'}}>{gl}</div>
                <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(175px,1fr))',gap:'5px'}}>
                  {displayable.map(([k,f]) => (
                    <label key={k} style={{display:'flex',alignItems:'center',gap:'7px',fontSize:'13px',cursor:'pointer',padding:'4px 6px',borderRadius:'6px',color:cols.includes(k)?'var(--blue)':'var(--text2)'}}>
                      <input type="checkbox" checked={cols.includes(k)} style={{accentColor:'var(--blue)'}} onChange={e=>saveCols(e.target.checked?[...cols,k]:cols.filter(x=>x!==k))}/>{f.label}
                    </label>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}

      <div className="table-wrap">
        {loading&&<div style={{padding:'7px 16px',background:'var(--blue-l)',borderBottom:'1px solid var(--blue-m)',fontSize:'12px',color:'var(--blue)',fontWeight:'500',display:'flex',alignItems:'center',gap:'7px'}}><span className="spinner" style={{width:'13px',height:'13px',borderWidth:'2px'}}/>Loading…</div>}
        <table className="data-table">
          <thead>
            <tr>
              <th style={{width:'42px'}}><input type="checkbox" checked={rows.length>0&&selected.length===rows.length} onChange={selectAll}/></th>
              {cols.map(col=>(
                <th key={col} className={SORT_FIELDS.includes(col)?'sortable':''} onClick={()=>SORT_FIELDS.includes(col)&&handleSort(col)}>
                  <div style={{display:'flex',alignItems:'center',gap:'4px'}}>
                    {CANDIDATE_FIELDS[col]?.label||col}
                    {sort.field===col&&(sort.dir==='asc'?<ChevronUp size={11} color="var(--blue)"/>:<ChevronDown size={11} color="var(--blue)"/>)}
                  </div>
                </th>
              ))}
              <th style={{width:'110px'}}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(c=>(
              <tr key={c.id} className={selected.includes(c.id)?'selected':''}>
                <td onClick={e=>{e.stopPropagation();toggleSelect(c.id)}}><input type="checkbox" checked={selected.includes(c.id)} onChange={()=>toggleSelect(c.id)}/></td>
                {cols.map(col=>(
                  <td key={col} onClick={()=>navigate(`/candidates/${c.id}`)}>
                    <CellValue col={col} val={c[col]} candidateId={c.id}/>
                  </td>
                ))}
                <td>
                  <div style={{display:'flex',gap:'3px'}}>
                    <button className="btn-icon" title="View" onClick={e=>{e.stopPropagation();navigate(`/candidates/${c.id}`)}}><Eye size={14}/></button>
                    {can('write')&&<button className="btn-icon" title="Edit" onClick={e=>{e.stopPropagation();setEditCandidate(c);setShowModal(true)}}><Pencil size={14}/></button>}
                    {can('screen')&&<button className="btn-icon" title="Screen" onClick={e=>{e.stopPropagation();navigate(`/screening/${c.id}`)}}><ClipboardList size={14}/></button>}
                    {can('delete')&&<button className="btn-icon danger" title="Delete" onClick={e=>handleDelete(c.id,e)}><Trash2 size={14}/></button>}
                  </div>
                </td>
              </tr>
            ))}
            {!loading&&rows.length===0&&(
              <tr><td colSpan={cols.length+2}>
                <div className="empty-state">
                  <div style={{width:'48px',height:'48px',margin:'0 auto 14px',color:'var(--text4)',display:'flex',alignItems:'center',justifyContent:'center'}}><Search size={40}/></div>
                  <div className="empty-title">No candidates found</div>
                  <div className="empty-sub">Adjust your search or clear filters</div>
                </div>
              </td></tr>
            )}
          </tbody>
        </table>
      </div>

      {totalPages>1&&(
        <div className="pagination">
          <button disabled={page===1} onClick={()=>load(1)}>«</button>
          <button disabled={page===1} onClick={()=>load(page-1)}>‹</button>
          <span>Page <strong>{page}</strong> of {totalPages} · {total.toLocaleString()} results</span>
          <button disabled={page===totalPages} onClick={()=>load(page+1)}>›</button>
          <button disabled={page===totalPages} onClick={()=>load(totalPages)}>»</button>
        </div>
      )}

      {showModal&&<CandidateModal candidate={editCandidate} onClose={()=>{setShowModal(false);setEditCandidate(null);load(page)}}/>}
      {showBulk&&<BulkEditModal ids={selected} onClose={()=>setShowBulk(false)} onDone={()=>{setShowBulk(false);setSelected([]);load(page)}}/>}
      {showImport&&<ImportModal onClose={()=>{setShowImport(false);load(1)}}/>}
    </div>
  )
}
