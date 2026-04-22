import { useState, useRef } from 'react'
import { X, Upload, ClipboardPaste, BookOpen, CheckCircle, AlertCircle } from 'lucide-react'
import { db } from '../lib/db'
import { useAuth } from '../contexts/AuthContext'
import { useAudit } from '../contexts/AuditContext'
import { parseCSVText, mapCSVRow } from '../contexts/DataContext'

export default function ImportModal({ onClose }) {
  const { currentUser } = useAuth()
  const { log } = useAudit()
  const [tab, setTab] = useState('paste')
  const [text, setText] = useState('')
  const [parsed, setParsed] = useState([])
  const [step, setStep] = useState(1)
  const [importing, setImporting] = useState(false)
  const [progress, setProgress] = useState(0)
  const [imported, setImported] = useState(0)
  const [error, setError] = useState('')
  const fileRef = useRef()

  const handleParse = () => {
    setError('')
    const lines = parseCSVText(text)
    if (lines.length < 2) { setError('Could not parse. Ensure the first row contains column headers.'); return }
    const headers = lines[0].map(h => h.replace(/^"|"$/g,'').trim())
    const rows = lines.slice(1).filter(r => r.some(c => c.trim())).map(r => mapCSVRow(headers, r)).filter(r => r.firstName || r.lastName)
    if (!rows.length) { setError('No valid rows found. Ensure First Name / Last Name columns exist.'); return }
    setParsed(rows); setStep(2)
  }

  const handleImport = async () => {
    setImporting(true); setProgress(0)
    try {
      const CHUNK = 500
      let done = 0
      for (let i = 0; i < parsed.length; i += CHUNK) {
        const chunk = parsed.slice(i, i + CHUNK)
        await db.candidates.bulkInsert(chunk)
        done += chunk.length
        setProgress(Math.round(done/parsed.length*100))
      }
      log('BULK_IMPORT',`Imported ${parsed.length} candidates`,currentUser.id,currentUser.name)
      setImported(parsed.length); setStep(3)
    } catch(e) { setError(`Import failed: ${e.message}`); setImporting(false) }
  }

  const handleFile = (e) => {
    const f = e.target.files[0]; if(!f) return
    const reader = new FileReader(); reader.onload = ev => setText(ev.target.result); reader.readAsText(f)
  }

  const PREV_COLS = ['firstName','lastName','phone','location','position','availableYesNo','technicalScreening']

  return (
    <div style={{position:'fixed',inset:0,background:'rgba(15,23,42,.45)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:1000,padding:'20px',backdropFilter:'blur(2px)'}}>
      <div style={{background:'var(--surface)',border:'1px solid var(--border)',borderRadius:'20px',width:'100%',maxWidth:'780px',boxShadow:'var(--sh-lg)'}}>
        <div style={{padding:'20px 26px',borderBottom:'1px solid var(--border)',display:'flex',justifyContent:'space-between',alignItems:'center',background:'var(--surface2)',borderRadius:'20px 20px 0 0'}}>
          <div>
            <h2 style={{color:'var(--text)',margin:'0 0 2px',fontSize:'19px',fontWeight:'800'}}>Import Candidates</h2>
            <p style={{color:'var(--text3)',margin:0,fontSize:'12.5px'}}>Supports your exact Google Sheets CSV format — handles 10,000+ rows</p>
          </div>
          <button onClick={onClose} style={{background:'none',border:'1px solid var(--border)',borderRadius:'8px',color:'var(--text3)',cursor:'pointer',padding:'6px 10px',display:'flex'}}><X size={16}/></button>
        </div>

        <div style={{padding:'24px 26px'}}>
          {step===1&&(
            <>
              <div style={{display:'flex',gap:'8px',marginBottom:'20px'}}>
                {[['paste',<ClipboardPaste size={14}/>,'Paste CSV'],['file',<Upload size={14}/>,'Upload File'],['guide',<BookOpen size={14}/>,'Guide']].map(([t,ico,l])=>(
                  <button key={t} onClick={()=>setTab(t)}
                    style={{padding:'8px 16px',borderRadius:'9px',border:`1px solid ${tab===t?'var(--blue)':'var(--border2)'}`,background:tab===t?'var(--blue-l)':'var(--bg)',color:tab===t?'var(--blue)':'var(--text3)',cursor:'pointer',fontSize:'13px',fontWeight:tab===t?'700':'500',display:'flex',alignItems:'center',gap:'6px'}}>
                    {ico}{l}
                  </button>
                ))}
              </div>

              {tab==='paste'&&(
                <>
                  <div style={{background:'var(--blue-l)',border:'1px solid var(--blue-m)',borderRadius:'9px',padding:'11px 14px',marginBottom:'14px',fontSize:'13px',color:'var(--blue)',fontWeight:'500'}}>
                    In Google Sheets: <strong>File → Download → CSV</strong> → Open in Notepad → Select All → Copy → Paste below
                  </div>
                  <textarea value={text} onChange={e=>setText(e.target.value)} rows={11} placeholder="First Name,Last Name,Phone,Email,Last Updated,Available Yes/No,Location,Position,Techical Screening,…&#10;John,Smith,(780) 123-4567,john@email.com,Apr 15 2026,Yes,Edmonton,QC Inspector 2,Completed,…"
                    style={{width:'100%',background:'var(--bg)',border:'1px solid var(--border2)',borderRadius:'10px',padding:'13px',color:'var(--text)',fontSize:'12px',fontFamily:"'DM Mono',monospace",resize:'vertical',boxSizing:'border-box',outline:'none'}}/>
                </>
              )}
              {tab==='file'&&(
                <>
                  <div style={{border:'2px dashed var(--border2)',borderRadius:'14px',padding:'48px',textAlign:'center',cursor:'pointer',transition:'all .15s'}}
                    onClick={()=>fileRef.current.click()}
                    onMouseEnter={e=>{e.currentTarget.style.borderColor='var(--blue)';e.currentTarget.style.background='var(--blue-l)'}}
                    onMouseLeave={e=>{e.currentTarget.style.borderColor='var(--border2)';e.currentTarget.style.background='transparent'}}>
                    <Upload size={36} style={{margin:'0 auto 14px',color:'var(--text4)'}}/>
                    <p style={{fontWeight:'700',fontSize:'15px',color:'var(--text)',margin:'0 0 6px'}}>Click to upload CSV</p>
                    <p style={{color:'var(--text3)',fontSize:'13px',margin:0}}>Download from Google Sheets via File → Download → CSV</p>
                    <input ref={fileRef} type="file" accept=".csv,.tsv,.txt" onChange={handleFile} style={{display:'none'}}/>
                  </div>
                  {text&&<div style={{marginTop:'12px',background:'var(--green-l)',border:'1px solid var(--green-m)',borderRadius:'9px',padding:'10px 14px',color:'var(--green)',fontSize:'13.5px',fontWeight:'600',display:'flex',alignItems:'center',gap:'7px'}}><CheckCircle size={15}/>File loaded — {text.split('\n').length-1} rows detected</div>}
                </>
              )}
              {tab==='guide'&&(
                <div style={{background:'var(--bg)',border:'1px solid var(--border)',borderRadius:'14px',padding:'22px'}}>
                  <h4 style={{fontWeight:'800',marginBottom:'16px',color:'var(--text)'}}>How to Import from Google Sheets</h4>
                  {[['1','Open your Google Sheet (Engrity Database)'],['2','File → Download → Comma Separated Values (.csv)'],['3','Open the .csv in Notepad (right-click → Open with → Notepad)'],['4','Press Ctrl+A then Ctrl+C (Select All & Copy)'],['5','Switch to the Paste tab above and press Ctrl+V'],['6','Click Preview Import to verify, then Import']].map(([n,t])=>(
                    <div key={n} style={{display:'flex',gap:'12px',marginBottom:'11px',alignItems:'flex-start'}}>
                      <div style={{width:'24px',height:'24px',background:'var(--blue)',color:'#fff',borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'11px',fontWeight:'800',flexShrink:0}}>{n}</div>
                      <p style={{color:'var(--text2)',margin:0,fontSize:'13.5px',paddingTop:'2px'}}>{t}</p>
                    </div>
                  ))}
                  <div style={{background:'var(--green-l)',border:'1px solid var(--green-m)',borderRadius:'9px',padding:'12px 14px',marginTop:'8px'}}>
                    <p style={{color:'var(--green)',fontSize:'12.5px',margin:0,fontWeight:'600'}}>All 107 columns from your database are auto-mapped. X / yes / Yes / TRUE → true for certifications. Handles 10,000+ rows via chunked import.</p>
                  </div>
                </div>
              )}

              {error&&<div style={{marginTop:'12px',background:'var(--red-l)',border:'1px solid var(--red-m)',borderRadius:'9px',padding:'10px 14px',color:'var(--red)',fontSize:'13px',fontWeight:'500',display:'flex',alignItems:'center',gap:'7px'}}><AlertCircle size={14}/>{error}</div>}
              {text&&tab!=='guide'&&<button className="btn btn-primary" style={{marginTop:'16px'}} onClick={handleParse}>Preview Import →</button>}
            </>
          )}

          {step===2&&(
            <>
              <div style={{background:'var(--green-l)',border:'1px solid var(--green-m)',borderRadius:'9px',padding:'11px 14px',marginBottom:'16px',color:'var(--green)',fontSize:'13.5px',fontWeight:'600',display:'flex',alignItems:'center',gap:'7px'}}>
                <CheckCircle size={15}/>Parsed {parsed.length.toLocaleString()} candidates successfully
              </div>
              <p style={{color:'var(--text3)',fontSize:'13px',marginBottom:'12px',fontWeight:'700',textTransform:'uppercase',letterSpacing:'.5px'}}>Preview — first 6 rows</p>
              <div style={{overflowX:'auto',marginBottom:'18px',borderRadius:'10px',border:'1px solid var(--border)'}}>
                <table style={{width:'100%',fontSize:'12.5px',borderCollapse:'collapse'}}>
                  <thead><tr style={{background:'var(--surface2)'}}>{PREV_COLS.map(h=><th key={h} style={{padding:'9px 12px',color:'var(--text3)',textAlign:'left',borderBottom:'1px solid var(--border)',fontSize:'11px',fontWeight:'800',textTransform:'uppercase'}}>{h}</th>)}</tr></thead>
                  <tbody>{parsed.slice(0,6).map((r,i)=>(
                    <tr key={i} style={{borderBottom:'1px solid var(--border)'}}>
                      {PREV_COLS.map(k=><td key={k} style={{padding:'9px 12px',color:'var(--text2)'}}>{r[k]===true?'✓':r[k]===false?'—':r[k]||'—'}</td>)}
                    </tr>
                  ))}</tbody>
                </table>
              </div>
              {importing&&(
                <div style={{marginBottom:'16px'}}>
                  <div style={{display:'flex',justifyContent:'space-between',marginBottom:'6px',fontSize:'13px',color:'var(--text3)',fontWeight:'500'}}>
                    <span>Importing…</span><span>{progress}%</span>
                  </div>
                  <div style={{height:'7px',background:'var(--border)',borderRadius:'4px',overflow:'hidden'}}>
                    <div style={{height:'100%',background:'var(--blue)',borderRadius:'4px',width:`${progress}%`,transition:'width .3s'}}/>
                  </div>
                </div>
              )}
              {error&&<div style={{marginBottom:'14px',background:'var(--red-l)',border:'1px solid var(--red-m)',borderRadius:'9px',padding:'10px 14px',color:'var(--red)',fontSize:'13px'}}>{error}</div>}
              <div style={{display:'flex',gap:'9px'}}>
                <button className="btn btn-secondary" onClick={()=>setStep(1)} disabled={importing}>← Back</button>
                <button className="btn btn-success" onClick={handleImport} disabled={importing}>
                  {importing?<><span className="spinner" style={{borderColor:'rgba(22,163,74,.3)',borderTopColor:'var(--green)'}}/>Importing…</>:<><CheckCircle size={14}/>Import {parsed.length.toLocaleString()} Candidates</>}
                </button>
              </div>
            </>
          )}

          {step===3&&(
            <div style={{textAlign:'center',padding:'48px 20px'}}>
              <CheckCircle size={56} style={{margin:'0 auto 18px',color:'var(--green)'}}/>
              <h2 style={{color:'var(--green)',marginBottom:'8px',fontSize:'24px',fontWeight:'800'}}>Import Complete</h2>
              <p style={{color:'var(--text3)',fontSize:'15px',marginBottom:'24px'}}>{imported.toLocaleString()} candidates added to the database</p>
              <button className="btn btn-primary" onClick={onClose}>Done</button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
