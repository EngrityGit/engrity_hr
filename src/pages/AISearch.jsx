import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Sparkles, Send, Download, Users, CheckCircle, XCircle, Award, MapPin, Phone, Zap, Info } from 'lucide-react'
import { db, isConfigured } from '../lib/db'
import { localCandidatesApi } from '../lib/localStore'
import './Pages.css'

// ─── Algorithmic fallback (no API key needed) ─────────────────────────────────
function algorithmicSearch(query, candidates) {
  const q = query.toLowerCase()

  const certMap = {
    cwb1:/\bcwb\s*1\b|\bcwb\s*level\s*1\b/i, cwb2:/\bcwb\s*2\b|\bcwb\s*level\s*2\b/i, cwb3:/\bcwb\s*3\b|\bcwb\s*level\s*3\b/i,
    api510:/\bapi\s*510\b/i, api570:/\bapi\s*570\b/i, api571:/\bapi\s*571\b/i, api580:/\bapi\s*580\b/i,
    api650:/\bapi\s*650\b/i, api653:/\bapi\s*653\b/i, api1104:/\bapi\s*1104\b/i, api1169:/\bapi\s*1169\b/i,
    nace1:/\bnace\s*1\b|\bnace\s*level\s*1\b/i, nace2:/\bnace\s*2\b|\bnace\s*level\s*2\b/i,
    asmeB313:/\basme\s*b31\.3\b/i, csaZ662:/\bcsa\s*z662\b/i, asme89:/\basme\s*8/i,
  }
  const reqCerts = Object.entries(certMap).filter(([,rx])=>rx.test(query)).map(([k])=>k)

  const flags = {
    civil:/\bcivil\b/i.test(query), welding:/\bweld/i.test(query), coating:/\bcoat/i.test(query),
    ndt:/\bndt\b|\bnde\b/i.test(query), inService:/\bin.?service\b|\babsa\b/i.test(query),
    qc:/\bqc\b|\bquality\s*control\b/i.test(query), qa:/\bqa\b|\bquality\s*assurance\b/i.test(query),
    pipeline:/\bpipeline\b/i.test(query), structural:/\bstructural\b/i.test(query),
    turnaround:/\bturnaround\b|\bshutdown\b/i.test(query), mechanical:/\bmechanical\b/i.test(query),
  }

  const locMatch = query.match(/\bin\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/i)
  const locFilter = locMatch ? locMatch[1].toLowerCase() : null
  const wantAvail = /\bavailable\b/i.test(query) && !/not\s*available/i.test(query)

  const scored = candidates.map(c => {
    let score = 0; const reasons = []
    const text = [c.position,c.inspectorType,c.commentsNotes,c.qa,c.coordinator,c.supervisingOrPm,c.engineerExp,c.turnover,c.lead].filter(Boolean).join(' ').toLowerCase()

    reqCerts.forEach(k => { if(c[k]===true){score+=35;reasons.push(k.toUpperCase().replace(/([0-9])/,' $1').replace('API ','API ').trim())} })

    if(flags.civil&&(text.includes('civil')||(c.position||'').toLowerCase().includes('civil')||(c.inspectorType||'').toLowerCase().includes('civil'))){score+=28;reasons.push('Civil')}
    if(flags.welding&&(c.cwb1||c.cwb2||c.cwb3||text.includes('weld'))){score+=22;reasons.push('Welding')}
    if(flags.coating&&(c.coating||text.includes('coat'))){score+=22;reasons.push('Coating')}
    if(flags.ndt&&c.ndtNde){score+=22;reasons.push('NDT/NDE')}
    if(flags.inService&&(c.api510||c.api570||text.includes('in-service')||text.includes('absa'))){score+=22;reasons.push('In-Service')}
    if(flags.qc&&(c.qc===true||c.qc==='Yes'||c.qc==='yes')){score+=18;reasons.push('QC')}
    if(flags.qa&&c.qa){score+=18;reasons.push('QA')}
    if(flags.pipeline&&(c.pipeline||c.csaZ662)){score+=12;reasons.push('Pipeline')}
    if(flags.structural&&(text.includes('structural')||(c.structural||0)>0)){score+=12;reasons.push('Structural')}
    if(flags.turnaround&&(c.shutdownTurnaround||text.includes('turnaround'))){score+=12;reasons.push('T/A')}
    if(locFilter&&(c.location||'').toLowerCase().includes(locFilter)){score+=10;reasons.push('Location')}
    if(wantAvail&&(c.availableYesNo==='Yes'||c.availableYesNo===true)){score+=6}

    const wordHits = q.split(/\s+/).filter(w=>w.length>3).filter(w=>(c.position||'').toLowerCase().includes(w)||(c.inspectorType||'').toLowerCase().includes(w))
    score += wordHits.length*6

    return {...c, _score:score, _reasons:[...new Set(reasons)]}
  })

  const matched = scored.filter(c=>c._score>0).sort((a,b)=>b._score-a._score)
  return {
    type:'algorithmic',
    summary:`Found ${matched.length} candidates matching your query. Ranked by relevance score.`,
    reasoning:`Matched on: ${[...reqCerts,...Object.entries(flags).filter(([,v])=>v).map(([k])=>k)].join(', ')||'general keywords'}`,
    available: matched.filter(c=>c.availableYesNo==='Yes'||c.availableYesNo===true),
    notAvailable: matched.filter(c=>c.availableYesNo!=='Yes'&&c.availableYesNo!==true),
    all: matched,
  }
}

const PRESETS = [
  { label:'Civil QC Inspectors — Available', q:'Available Civil QC Inspector' },
  { label:'CWB Level 2 Welding', q:'CWB 2 welding inspector available' },
  { label:'CWB Level 1 Inspectors', q:'CWB 1 inspector' },
  { label:'API 510 In-Service', q:'API 510 in-service inspector ABSA' },
  { label:'API 570 Piping', q:'API 570 piping inspector available' },
  { label:'NACE 1 Coating', q:'NACE 1 coating inspector' },
  { label:'NDT/NDE Technicians', q:'NDT NDE technician available' },
  { label:'Pipeline CSA Z662', q:'pipeline CSA Z662 inspector' },
  { label:'QC Available Edmonton', q:'QC Inspector available in Edmonton' },
  { label:'Turnaround Inspectors', q:'turnaround shutdown inspector available' },
  { label:'QA Coordinators', q:'QA coordinator available' },
  { label:'Structural Inspectors', q:'structural inspector available' },
]

export default function AISearch() {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState(null)
  const [loading, setLoading] = useState(false)
  const [activeTab, setActiveTab] = useState('available')
  const [mode, setMode] = useState('') // 'ai' | 'algorithm'
  const hasAIKey = !!(import.meta.env.VITE_ANTHROPIC_KEY)

  const handleSearch = async () => {
    if (!query.trim()) return
    setLoading(true); setResults(null)

    try {
      // Load all candidates for processing
      let allCandidates = []
      const result = db.candidates.search('', {}, {field:'lastName',dir:'asc'}, 1, 3000)
      if (result?.then) {
        const r = await result; allCandidates = r.data || []
      } else if (result?.data) {
        allCandidates = result.data
      }

      if (hasAIKey && allCandidates.length > 0) {
        try {
          setMode('ai')
          const aiResult = await db.ai.search(query, allCandidates)
          // Map AI-returned IDs back to full candidate objects
          const idToC = Object.fromEntries(allCandidates.map(c=>[c.id,c]))
          setResults({
            ...aiResult,
            type:'ai',
            available: (aiResult.available||[]).map(id=>idToC[id]).filter(Boolean),
            notAvailable: (aiResult.notAvailable||[]).map(id=>idToC[id]).filter(Boolean),
            all: [...(aiResult.available||[]),...(aiResult.notAvailable||[])].map(id=>idToC[id]).filter(Boolean),
          })
          return
        } catch(e) {
          console.warn('AI search failed, falling back to algorithm:', e.message)
        }
      }

      setMode('algorithm')
      setResults(algorithmicSearch(query, allCandidates))
    } catch(e) { console.error(e) }
    finally { setLoading(false) }
  }

  const exportResults = (list) => {
    if(!list?.length) return
    const hdrs = ['firstName','lastName','phone','email','location','position','availableYesNo','technicalScreening','inspectorType']
    const csv = [hdrs.join(','), ...list.map(r=>hdrs.map(h=>JSON.stringify(r[h]??'')).join(','))].join('\n')
    const a = document.createElement('a'); a.href='data:text/csv;charset=utf-8,'+encodeURIComponent(csv)
    a.download=`ai_search_${Date.now()}.csv`; a.click()
  }

  const display = results ? (activeTab==='available'?results.available:activeTab==='unavailable'?results.notAvailable:results.all) : []

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title" style={{display:'flex',alignItems:'center',gap:'10px'}}>
            <Sparkles size={22} color="var(--purple)"/> AI Search
          </h1>
          <p className="page-subtitle">Describe who you need — AI or smart algorithm finds the best matches across your entire database</p>
        </div>
        {!hasAIKey&&(
          <div style={{display:'flex',alignItems:'center',gap:'7px',padding:'7px 14px',background:'var(--amber-l)',border:'1px solid var(--amber-m)',borderRadius:'var(--r-md)',fontSize:'12.5px',color:'var(--amber)',fontWeight:'600'}}>
            <Info size={14}/> Set VITE_ANTHROPIC_KEY for AI mode
          </div>
        )}
      </div>

      <div className="card" style={{marginBottom:'20px'}}>
        <textarea className="ai-input" rows={3} value={query}
          onChange={e=>setQuery(e.target.value)}
          onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();handleSearch()}}}
          placeholder={'Try: "I need an available Civil QC Inspector in Edmonton for a turnaround"\nOr: "Find all CWB Level 2 welding inspectors with API 570"\nOr: "Available pipeline inspectors with CSA Z662 willing to travel"'}/>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginTop:'12px',gap:'12px',flexWrap:'wrap'}}>
          <div className="preset-chips">
            {PRESETS.map(p=><button key={p.label} className="preset-chip" onClick={()=>setQuery(p.q)}>{p.label}</button>)}
          </div>
          <button className="btn btn-primary" onClick={handleSearch} disabled={loading||!query.trim()} style={{flexShrink:0,gap:'7px'}}>
            {loading?<><span className="spinner" style={{borderColor:'rgba(255,255,255,.3)',borderTopColor:'#fff'}}/>Searching…</>:<><Send size={14}/>Search</>}
          </button>
        </div>
      </div>

      {results&&(
        <>
          <div className="card card-sm" style={{marginBottom:'16px'}}>
            <div style={{display:'flex',gap:'16px',alignItems:'flex-start',flexWrap:'wrap'}}>
              <div style={{flex:1}}>
                <div style={{display:'flex',alignItems:'center',gap:'8px',marginBottom:'6px'}}>
                  <span style={{fontSize:'13px',fontWeight:'700',color:'var(--text)'}}>{results.summary}</span>
                  <span style={{padding:'2px 9px',borderRadius:'10px',fontSize:'11px',fontWeight:'700',background:mode==='ai'?'var(--purple-l)':'var(--blue-l)',color:mode==='ai'?'var(--purple)':'var(--blue)',border:`1px solid ${mode==='ai'?'var(--purple-m)':'var(--blue-m)'}`}}>
                    {mode==='ai'?'Claude AI':'Smart Algorithm'}
                  </span>
                </div>
                {results.reasoning&&<p style={{fontSize:'12.5px',color:'var(--text3)',margin:0}}>{results.reasoning}</p>}
              </div>
              <button className="btn btn-secondary" onClick={()=>exportResults(display)} style={{flexShrink:0}}>
                <Download size={14}/> Export {display.length}
              </button>
            </div>
          </div>

          <div className="tab-bar" style={{marginBottom:'16px'}}>
            <button className={`tab-btn ${activeTab==='available'?'active':''}`} onClick={()=>setActiveTab('available')}>
              Available <span className="badge" style={{background:'var(--green)'}}>{results.available.length}</span>
            </button>
            <button className={`tab-btn ${activeTab==='unavailable'?'active':''}`} onClick={()=>setActiveTab('unavailable')}>
              Not Available <span className="badge" style={{background:'var(--red)'}}>{results.notAvailable.length}</span>
            </button>
            <button className={`tab-btn ${activeTab==='all'?'active':''}`} onClick={()=>setActiveTab('all')}>
              All Matches <span className="badge">{results.all.length}</span>
            </button>
          </div>

          {loading ? (
            <div className="result-grid">{[...Array(6)].map((_,i)=><div key={i} className="skeleton" style={{height:120}}/>)}</div>
          ) : display.length===0 ? (
            <div className="card empty-state"><Sparkles size={40} style={{margin:'0 auto 14px',color:'var(--text4)'}}/><div className="empty-title">No results in this tab</div><div className="empty-sub">Try the All Matches tab or refine your search</div></div>
          ) : (
            <div className="result-grid">
              {display.map(c=>{
                const isAvail=c.availableYesNo==='Yes'||c.availableYesNo===true
                return (
                  <div key={c.id} className="result-card" onClick={()=>navigate(`/candidates/${c.id}`)}>
                    <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:'10px'}}>
                      <div style={{display:'flex',gap:'10px',alignItems:'center'}}>
                        <div style={{width:'40px',height:'40px',borderRadius:'10px',background:'var(--blue-l)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'13px',fontWeight:'800',color:'var(--blue)',flexShrink:0}}>
                          {(c.firstName?.[0]||'?')+(c.lastName?.[0]||'')}
                        </div>
                        <div>
                          <div style={{fontWeight:'700',fontSize:'14.5px',color:'var(--text)'}}>{c.firstName} {c.lastName}</div>
                          <div style={{fontSize:'12px',color:'var(--text3)'}}>{c.position||'No position'}</div>
                        </div>
                      </div>
                      <div style={{display:'flex',flexDirection:'column',alignItems:'flex-end',gap:'4px'}}>
                        <span className={`pill ${isAvail?'pill-green':'pill-red'}`} style={{fontSize:'11px'}}>
                          {isAvail?<CheckCircle size={10}/>:<XCircle size={10}/>}{isAvail?'Available':'Unavailable'}
                        </span>
                        {c._score&&<span style={{fontSize:'10px',color:'var(--text4)',background:'var(--bg)',padding:'1px 7px',borderRadius:'8px',border:'1px solid var(--border)'}}>Score {c._score}</span>}
                      </div>
                    </div>
                    <div style={{display:'flex',gap:'5px',flexWrap:'wrap'}}>
                      {(c._reasons||[]).map(r=><span key={r} style={{padding:'2px 8px',background:'var(--blue-l)',border:'1px solid var(--blue-m)',borderRadius:'10px',fontSize:'11px',color:'var(--blue)',fontWeight:'600',display:'flex',alignItems:'center',gap:'3px'}}><Award size={9}/>{r}</span>)}
                      {c.location&&<span style={{fontSize:'11px',color:'var(--text3)',display:'flex',alignItems:'center',gap:'3px'}}><MapPin size={10}/>{c.location}</span>}
                      {c.phone&&<span style={{fontSize:'11px',color:'var(--text3)',display:'flex',alignItems:'center',gap:'3px'}}><Phone size={10}/>{c.phone}</span>}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </>
      )}

      {!results&&!loading&&(
        <div className="card empty-state" style={{padding:'72px'}}>
          <Sparkles size={48} style={{margin:'0 auto 18px',color:'var(--purple)'}}/>
          <div className="empty-title" style={{fontSize:'20px',marginBottom:'10px'}}>AI-Powered Candidate Search</div>
          <p style={{color:'var(--text3)',maxWidth:'520px',margin:'0 auto 24px',lineHeight:'1.7',textAlign:'center'}}>
            Describe your requirement in plain English. {hasAIKey?'Claude AI':'The smart algorithm'} reads every candidate\'s certifications, discipline, notes, and availability to rank the best matches.
            {!hasAIKey&&<span style={{display:'block',marginTop:'8px',color:'var(--amber)',fontSize:'13px'}}>Add VITE_ANTHROPIC_KEY to .env for full Claude AI matching.</span>}
          </p>
          <div className="preset-chips" style={{justifyContent:'center',maxWidth:'680px',margin:'0 auto'}}>
            {PRESETS.slice(0,8).map(p=><button key={p.label} className="preset-chip" onClick={()=>setQuery(p.q)} style={{padding:'8px 16px'}}>{p.label}</button>)}
          </div>
        </div>
      )}
    </div>
  )
}
