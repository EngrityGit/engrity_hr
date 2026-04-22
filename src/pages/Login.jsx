import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Hexagon, Eye, EyeOff } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useAudit } from '../contexts/AuditContext'
import { DB_MODE } from '../lib/db'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const { log } = useAudit()
  const navigate = useNavigate()

  const handleSubmit = (e) => {
    e.preventDefault(); setError(''); setLoading(true)
    setTimeout(() => {
      const r = login(email, password)
      setLoading(false)
      if (r.success) { log('LOGIN', `Login: ${email}`, email, email); navigate('/dashboard') }
      else setError(r.error)
    }, 350)
  }

  const demos = [
    { email:'admin@hrm.com', pass:'Admin@123', role:'Admin', color:'#dc2626' },
    { email:'manager@hrm.com', pass:'Manager@123', role:'Manager', color:'#d97706' },
    { email:'recruiter@hrm.com', pass:'Recruit@123', role:'Recruiter', color:'#0071fe' },
  ]

  return (
    <div style={{minHeight:'100vh',background:'var(--bg)',display:'flex',alignItems:'center',justifyContent:'center',fontFamily:"'DM Sans',sans-serif"}}>
      <div style={{width:'100%',maxWidth:'400px',padding:'0 20px'}}>
        <div style={{textAlign:'center',marginBottom:'32px'}}>
          <div style={{width:'52px',height:'52px',background:'var(--blue)',borderRadius:'14px',display:'flex',alignItems:'center',justifyContent:'center',margin:'0 auto 14px',boxShadow:'0 4px 14px rgba(0,113,254,.3)'}}>
            <Hexagon size={26} color="#fff" strokeWidth={2.5}/>
          </div>
          <h1 style={{fontSize:'26px',fontWeight:'800',color:'var(--text)',margin:'0 0 5px',letterSpacing:'-.5px'}}>HRM Pro</h1>
          <p style={{color:'var(--text3)',margin:0,fontSize:'14px'}}>Human Resource Management</p>
        </div>

        <div style={{background:'var(--surface)',border:'1px solid var(--border)',borderRadius:'18px',padding:'32px',boxShadow:'var(--sh-md)'}}>
          <form onSubmit={handleSubmit}>
            <div style={{marginBottom:'18px'}}>
              <label className="form-label">Email Address</label>
              <input type="email" value={email} onChange={e=>setEmail(e.target.value)} required autoFocus
                className="form-input" placeholder="you@company.com"
                onFocus={e=>e.target.style.borderColor='var(--blue)'}
                onBlur={e=>e.target.style.borderColor='var(--border2)'}/>
            </div>
            <div style={{marginBottom:'22px',position:'relative'}}>
              <label className="form-label">Password</label>
              <input type={showPw?'text':'password'} value={password} onChange={e=>setPassword(e.target.value)} required
                className="form-input" placeholder="••••••••" style={{paddingRight:'40px'}}
                onFocus={e=>e.target.style.borderColor='var(--blue)'}
                onBlur={e=>e.target.style.borderColor='var(--border2)'}/>
              <button type="button" onClick={()=>setShowPw(!showPw)} style={{position:'absolute',right:'10px',bottom:'9px',background:'none',border:'none',color:'var(--text3)',cursor:'pointer',display:'flex'}}>
                {showPw?<EyeOff size={16}/>:<Eye size={16}/>}
              </button>
            </div>
            {error && <div style={{background:'var(--red-l)',border:'1px solid var(--red-m)',borderRadius:'9px',padding:'10px 14px',color:'var(--red)',fontSize:'13.5px',marginBottom:'18px',fontWeight:'500'}}>{error}</div>}
            <button type="submit" disabled={loading} className="btn btn-primary" style={{width:'100%',justifyContent:'center',padding:'11px',fontSize:'14.5px'}}>
              {loading ? <><span className="spinner" style={{borderColor:'rgba(255,255,255,.3)',borderTopColor:'#fff'}}/>Signing in…</> : 'Sign In →'}
            </button>
          </form>
        </div>

        <div style={{marginTop:'16px',background:'var(--surface)',border:'1px solid var(--border)',borderRadius:'14px',padding:'16px',boxShadow:'var(--sh-sm)'}}>
          <p style={{color:'var(--text3)',fontSize:'11px',fontWeight:'800',textTransform:'uppercase',letterSpacing:'.8px',margin:'0 0 10px'}}>Demo Accounts</p>
          {demos.map(d => (
            <div key={d.email} onClick={()=>{setEmail(d.email);setPassword(d.pass);setError('')}}
              style={{cursor:'pointer',padding:'7px 10px',borderRadius:'8px',display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'3px',transition:'background .15s'}}
              onMouseEnter={e=>e.currentTarget.style.background='var(--bg)'}
              onMouseLeave={e=>e.currentTarget.style.background='transparent'}>
              <span style={{color:'var(--text2)',fontSize:'13px'}}>{d.email}</span>
              <span style={{background:d.color+'18',color:d.color,padding:'2px 9px',borderRadius:'11px',fontSize:'11px',fontWeight:'700'}}>{d.role}</span>
            </div>
          ))}
        </div>

        <div style={{textAlign:'center',marginTop:'14px'}}>
          <span style={{fontSize:'11px',color:'var(--text4)'}}>
            Database: <strong style={{color:DB_MODE==='supabase'?'var(--green)':'var(--amber)'}}>{DB_MODE==='supabase'?'Supabase (Cloud)':'Local Storage'}</strong>
          </span>
        </div>
      </div>
    </div>
  )
}
