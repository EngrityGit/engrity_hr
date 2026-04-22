import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Filter, Play, Download, Eye, ChevronUp, ChevronDown, RotateCcw, Check } from 'lucide-react'
import { db } from '../lib/db'
import { CANDIDATE_FIELDS, calcOverallRating } from '../contexts/DataContext'
import './Pages.css'

const PRESETS = [
  { label:'Civil Inspectors — Available', filters:{ position:'civil', availableYesNo:'Yes' } },
  { label:'CWB 2 — Available', filters:{ cwb2:true, availableYesNo:'Yes' } },
  { label:'CWB 1 — Available', filters:{ cwb1:true, availableYesNo:'Yes' } },
  { label:'API 510 In-Service', filters:{ api510:true } },
  { label:'API 570 Piping', filters:{ api570:true } },
  { label:'API 1169 Pipeline', filters:{ api1169:true } },
  { label:'NACE 1 Coating', filters:{ nace1:true } },
  { label:'NDT / NDE Technicians', filters:{ ndtNde:true } },
  { label:'QC — Edmonton — Available', filters:{ qc:true, location:'Edmonton', availableYesNo:'Yes' } },
  { label:'QC — Calgary — Available', filters:{ qc:true, location:'Calgary', availableYesNo:'Yes' } },
  { label:'Priority 1 — Available', filters:{ priority:'1', availableYesNo:'Yes' } },
  { label:'Completed Screenings', filters:{ technicalScreening:'Completed' } },
  { label:'Contractors — Available', filters:{ contractorEmployee:'Contractor', availableYesNo:'Yes' } },
  { label:'CSA Z662 Pipeline', filters:{ csaZ662:true } },
  { label:'CWB 2 + API 510', filters:{ cwb2:true, api510:true } },
  { label:'ASME B31.3 — Available', filters:{ asmeB313:true, availableYesNo:'Yes' } },
  { label:'Turnaround / Shutdown', filters:{ shutdownTurnaround:true } },
  { label:'P1 + Completed Screening', filters:{ priority:'1', technicalScreening:'Completed' } },
]

const CERT_FIELDS = ['cwb1','cwb2','cwb3','api510','api570','api571','api577','api580','api650','api653','api936','api1104','api1169','api1570','api1650','nace1','nace2','nace3','asmeB311','asmeB313','csa4759','csaZ662','asme89','ndtNde','coating','qc','eAndI','pumpStation','compressorStation','plant','pipeline','shop','field','shutdownTurnaround','kearlLake','suncor','cnrlHorizon','tcEnergy']
const OUT_COLS = ['firstName','lastName','phone','location','position','availableYesNo','technicalScreening','priority','contractorEmployee','experience','contractorRates']

function CellVal({ col, val }) {
  if (val===undefined||val===null||val==='') return <span style={{color:'var(--text4)'}}>—</span>
  if (col==='availableYesNo') { const y=val==='Yes'||val===true; return <span className={`pill ${y?'pill-green':val==='Currently Hired'?'pill-teal':'pill-red'}`} style={{fontSize:'11px'}}>{val}</span> }
  if (col==='technicalScreening') { const m={Completed:'pill-green',Cancelled:'pill-red','Not Completed':'pill-red',Partial:'pill-amber'}; return <span className={`pill ${m[val]||'pill-gray'}`} style={{fontSize:'11px'}}>{val||'—'}</span> }
  if (col==='priority') { const c={1:'var(--red)',2:'var(--amber)',3:'var(--red)'}[val]; return <span style={{color:c||'var(--text3)',fontWeight:'700',fontSize:'12px'}}>{val?`P${val}`:''}</span> }
  if (typeof val==='boolean') return <span style={{color:val?'var(--green)':'var(--text4)',fontWeight:'600'}}>{val?'✓':'—'}</span>
  return <span>{String(val||'—').slice(0,28)}</span>
}

export default function QueryBuilder() {
  const navigate = useNavigate()
  const [filters, setFilters] = useState({})
  const [sort, setSort] = useState({field:'lastName',dir:'asc'})
  const [results, setResults] = useState(null)
  const [loading, setLoading] = useState(false)
  const [ran, setRan] = useState(false)

  const setF = (k, v) => setFilters(p => ({ ...p, [k]: v }))
  const unsetF = (k) => setFilters(p => { const n = { ...p }; delete n[k]; return n })
  const activeCount = Object.keys(filters).length

  const runQuery = async () => {
    setLoading(true)
    try {
      // Universal approach: works with both sync (local) and async (Supabase)
      const r = db.candidates.search('', filters, sort, 1, 5000)
      let data = []
      if (r && typeof r.then === 'function') {
        const res = await r; data = res.data || []
      } else if (r && r.data) {
        data = r.data
      }
      // Auto-calc skill rating
      data = data.map(c => ({ ...c, skillRating: calcOverallRating(c) ?? c.skillRating }))
      setResults(data); setRan(true)
    } catch (e) { console.error('QueryBuilder error:', e) }
    finally { setLoading(false) }
  }

  const applyPreset = (p) => { setFilters(p.filters); setRan(false); setResults(null) }

  const exportCSV = () => {
    if (!results?.length) return
    const csv = [OUT_COLS.join(','), ...results.map(r => OUT_COLS.map(h => JSON.stringify(r[h]??'')).join(','))].join('\n')
    const a = document.createElement('a'); a.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv)
    a.download = `query_${Date.now()}.csv`; a.click()
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title" style={{display:'flex',alignItems:'center',gap:'9px'}}><Filter size={20} color="var(--blue)"/>Query Builder</h1>
          <p className="page-subtitle">Multi-filter queries with instant results — export to CSV</p>
        </div>
        {ran&&results&&<button className="btn btn-secondary" onClick={exportCSV}><Download size={14}/> Export {results.length}</button>}
      </div>

      <div className="card card-sm" style={{marginBottom:'18px'}}>
        <div className="card-title" style={{marginBottom:'10px'}}>Preset Queries</div>
        <div style={{display:'flex',flexWrap:'wrap',gap:'6px'}}>
          {PRESETS.map(p=><button key={p.label} className="preset-chip" onClick={()=>applyPreset(p)}>{p.label}</button>)}
        </div>
      </div>

      <div className="qb-layout">
        <div className="card" style={{position:'sticky',top:'20px',maxHeight:'calc(100vh - 160px)',overflowY:'auto'}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'16px'}}>
            <span style={{fontWeight:'700',fontSize:'15px',color:'var(--text)'}}>Filters <span style={{color:'var(--blue)',fontSize:'13px',fontWeight:'600'}}>({activeCount} active)</span></span>
            {activeCount>0&&<button className="btn btn-ghost" style={{padding:'4px 9px',fontSize:'12px',gap:'4px'}} onClick={()=>{setFilters({});setRan(false);setResults(null)}}><RotateCcw size={12}/>Reset</button>}
          </div>

          {[['availableYesNo','Available',['','Yes','No','Currently Hired']],['technicalScreening','Screening',['','Completed','Partial','Not Completed','Cancelled']],['contractorEmployee','Type',['','Contractor','Employee']],['priority','Priority',['','1','2','3']]].map(([k,l,opts])=>(
            <div key={k} style={{marginBottom:'10px'}}>
              <label className="filter-label" style={{fontSize:'11px'}}>{l}</label>
              <select className="filter-select" style={{width:'100%',marginTop:'3px'}} value={filters[k]||''} onChange={e=>e.target.value?setF(k,e.target.value):unsetF(k)}>
                {opts.map(o=><option key={o} value={o}>{o||'Any'}</option>)}
              </select>
            </div>
          ))}
          {['location','position'].map(k=>(
            <div key={k} style={{marginBottom:'10px'}}>
              <label className="filter-label" style={{fontSize:'11px'}}>{k.charAt(0).toUpperCase()+k.slice(1)}</label>
              <input className="filter-input" style={{width:'100%',marginTop:'3px',boxSizing:'border-box'}} value={filters[k]||''} onChange={e=>e.target.value?setF(k,e.target.value):unsetF(k)} placeholder={`Any ${k}…`}/>
            </div>
          ))}

          <div style={{marginBottom:'14px',paddingBottom:'14px',borderBottom:'1px solid var(--border)',borderTop:'1px solid var(--border)',paddingTop:'14px',marginTop:'6px'}}>
            <div className="filter-label" style={{marginBottom:'9px'}}>Must Have</div>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'4px'}}>
              {CERT_FIELDS.map(k=>(
                <label key={k} style={{display:'flex',alignItems:'center',gap:'6px',fontSize:'12px',cursor:'pointer',padding:'4px 6px',borderRadius:'6px',background:filters[k]===true?'var(--blue-l)':'transparent',border:`1px solid ${filters[k]===true?'var(--blue-m)':'transparent'}`,color:filters[k]===true?'var(--blue)':'var(--text2)',fontWeight:filters[k]===true?'700':'400',transition:'all .1s'}}>
                  <input type="checkbox" checked={!!filters[k]} onChange={e=>e.target.checked?setF(k,true):unsetF(k)} style={{accentColor:'var(--blue)'}}/>
                  {CANDIDATE_FIELDS[k]?.label||k}
                </label>
              ))}
            </div>
          </div>

          <div style={{marginBottom:'14px'}}>
            <div className="filter-label" style={{marginBottom:'7px'}}>Sort By</div>
            <div style={{display:'flex',gap:'6px'}}>
              <select className="filter-select" style={{flex:1}} value={sort.field} onChange={e=>setSort(s=>({...s,field:e.target.value}))}>
                {['firstName','lastName','location','position','lastUpdated','priority','availableYesNo','technicalScreening'].map(f=><option key={f} value={f}>{CANDIDATE_FIELDS[f]?.label||f}</option>)}
              </select>
              <button className="btn btn-secondary" style={{padding:'7px 10px'}} onClick={()=>setSort(s=>({...s,dir:s.dir==='asc'?'desc':'asc'}))}>
                {sort.dir==='asc'?<ChevronUp size={14}/>:<ChevronDown size={14}/>}
              </button>
            </div>
          </div>

          <button className="btn btn-primary" style={{width:'100%',justifyContent:'center',padding:'11px'}} onClick={runQuery} disabled={loading}>
            {loading?<><span className="spinner" style={{borderColor:'rgba(255,255,255,.3)',borderTopColor:'#fff'}}/>Running…</>:<><Play size={14}/>Run Query{activeCount>0&&` (${activeCount} filters)`}</>}
          </button>
        </div>

        <div>
          {loading&&<div style={{display:'flex',flexDirection:'column',gap:'8px'}}>{[...Array(5)].map((_,i)=><div key={i} className="skeleton" style={{height:'46px'}}/>)}</div>}
          {!loading&&ran&&results&&(
            <>
              <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'12px'}}>
                <div style={{fontWeight:'700',fontSize:'15px',color:'var(--text)'}}>
                  {results.length.toLocaleString()} candidates
                  <span style={{color:'var(--green)',marginLeft:'8px',fontSize:'13px',fontWeight:'600'}}>
                    ({results.filter(c=>c.availableYesNo==='Yes'||c.availableYesNo===true).length} available)
                  </span>
                </div>
              </div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead><tr>{OUT_COLS.map(c=><th key={c}>{CANDIDATE_FIELDS[c]?.label||c}</th>)}<th style={{width:'52px'}}>View</th></tr></thead>
                  <tbody>
                    {results.slice(0,300).map(c=>(
                      <tr key={c.id}>
                        {OUT_COLS.map(col=><td key={col}><CellVal col={col} val={c[col]}/></td>)}
                        <td><button className="btn-icon" onClick={()=>navigate(`/candidates/${c.id}`)}><Eye size={14}/></button></td>
                      </tr>
                    ))}
                    {results.length===0&&<tr><td colSpan={OUT_COLS.length+1}><div className="empty-state"><div className="empty-title">No matches</div></div></td></tr>}
                  </tbody>
                </table>
              </div>
              {results.length>300&&<p style={{textAlign:'center',color:'var(--text3)',fontSize:'12.5px',marginTop:'10px'}}>Showing 300 of {results.length.toLocaleString()} — export to see all</p>}
            </>
          )}
          {!ran&&!loading&&(
            <div className="card empty-state" style={{padding:'72px'}}>
              <Filter size={44} style={{margin:'0 auto 16px',color:'var(--text4)'}}/>
              <div className="empty-title" style={{fontSize:'20px',marginBottom:'8px'}}>Query Builder</div>
              <p style={{color:'var(--text3)',fontSize:'13.5px',textAlign:'center'}}>Select filters or click a preset, then Run Query</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
