import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Users, UserCheck, ClipboardCheck, Zap, Wrench, Building2, Clock, Target, TrendingUp, MapPin, Award, ChevronRight } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area } from 'recharts'
import { db } from '../lib/db'
import { useAuth } from '../contexts/AuthContext'
import './Pages.css'

const CERT_KEYS = ['cwb1','cwb2','cwb3','api510','api570','api571','api580','api650','api653','api1104','api1169','nace1','nace2','csaZ662','asmeB313']
const CERT_LABELS = {cwb1:'CWB 1',cwb2:'CWB 2',cwb3:'CWB 3',api510:'API 510',api570:'API 570',api571:'API 571',api580:'API 580',api650:'API 650',api653:'API 653',api1104:'API 1104',api1169:'API 1169',nace1:'NACE 1',nace2:'NACE 2',csaZ662:'CSA Z662',asmeB313:'ASME B31.3'}

function StatCard({ icon: Icon, label, value, sub, color, onClick }) {
  return (
    <div className="stat-card" style={{'--accent':color}} onClick={onClick} role={onClick?'button':undefined}>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:'14px'}}>
        <div style={{width:'38px',height:'38px',background:color+'18',borderRadius:'10px',display:'flex',alignItems:'center',justifyContent:'center'}}>
          <Icon size={19} color={color} strokeWidth={2.5}/>
        </div>
        {onClick && <ChevronRight size={16} color="var(--text4)"/>}
      </div>
      <div className="stat-val">{typeof value==='number'?value.toLocaleString():value}</div>
      <div className="stat-label">{label}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  )
}

const CHART_COLORS = ['#0071fe','#6d28d9','#0891b2','#16a34a','#d97706','#dc2626','#7c3aed','#0e7490']

export default function Dashboard() {
  const { currentUser } = useAuth()
  const navigate = useNavigate()
  const [stats, setStats] = useState(null)
  const [positions, setPositions] = useState([])
  const [locations, setLocations] = useState([])
  const [certData, setCertData] = useState([])
  const [loading, setLoading] = useState(true)
  const [screeningCount, setScreeningCount] = useState(0)

  useEffect(() => {
    async function load() {
      try {
        const [s, pos, loc, sc] = await Promise.all([
          db.candidates.getStats(),
          db.candidates.getPositionCounts(),
          db.candidates.getLocationCounts(),
          db.screenings.getCount ? db.screenings.getCount() : Promise.resolve(0),
        ])
        setStats(s); setPositions(pos.map(([name,count])=>({name,count}))); setLocations(loc.map(([name,count])=>({name,count}))); setScreeningCount(sc)

        // Build cert data from all candidates (local store)
        const all = db.candidates.getAll ? db.candidates.getAll() : []
        if (Array.isArray(all)) {
          const cd = CERT_KEYS.map(k => ({ name: CERT_LABELS[k], count: all.filter(c=>c[k]===true).length })).filter(d=>d.count>0).sort((a,b)=>b.count-a.count).slice(0,10)
          setCertData(cd)
        }
      } catch(e){ console.error(e) }
      finally { setLoading(false) }
    }
    load()
  }, [])

  const availPct = stats ? Math.round(stats.available/Math.max(stats.total,1)*100) : 0
  const screenedPct = stats ? Math.round(stats.screened/Math.max(stats.total,1)*100) : 0

  const availData = stats ? [
    { name:'Available', value:stats.available, color:'var(--green)' },
    { name:'Unavailable', value:stats.total-stats.available, color:'var(--border2)' },
  ] : []

  if (loading) return (
    <div className="page">
      <div className="page-header"><div><div className="skeleton" style={{width:200,height:28,marginBottom:8}}/><div className="skeleton" style={{width:140,height:16}}/></div></div>
      <div className="stat-grid">{[...Array(8)].map((_,i)=><div key={i} className="skeleton" style={{height:110}}/>)}</div>
      <div className="dash-grid">{[...Array(4)].map((_,i)=><div key={i} className="skeleton" style={{height:240}}/>)}</div>
    </div>
  )

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Welcome back, {currentUser?.name} · {new Date().toLocaleDateString('en-CA',{weekday:'long',month:'long',day:'numeric',year:'numeric'})}</p>
        </div>
        <div className="header-actions">
          <button className="btn btn-secondary" onClick={()=>navigate('/candidates?import=1')}>Import CSV</button>
          <button className="btn btn-primary" onClick={()=>navigate('/candidates?new=1')}>Add Candidate</button>
        </div>
      </div>

      <div className="stat-grid">
        <StatCard icon={Users} label="Total Resources" value={stats?.total||0} sub="in database" color="var(--blue)" onClick={()=>navigate('/candidates')}/>
        <StatCard icon={UserCheck} label="Available Now" value={stats?.available||0} sub={`${availPct}% of total`} color="var(--green)" onClick={()=>navigate('/candidates?available=Yes')}/>
        <StatCard icon={ClipboardCheck} label="Screened" value={stats?.screened||0} sub={`${screenedPct}% screened`} color="var(--purple)" onClick={()=>navigate('/candidates?screening=Completed')}/>
        <StatCard icon={Zap} label="Priority 1" value={stats?.p1||0} sub="top priority" color="#f97316" onClick={()=>navigate('/candidates?priority=1')}/>
        <StatCard icon={Wrench} label="Contractors" value={stats?.contractors||0} sub="" color="var(--teal)"/>
        <StatCard icon={Building2} label="Employees" value={stats?.employees||0} sub="" color="#ec4899"/>
        <StatCard icon={Target} label="Screenings Done" value={screeningCount} sub="records" color="#84cc16"/>
        <StatCard icon={TrendingUp} label="Pending Screen" value={(stats?.total||0)-(stats?.screened||0)} sub="not yet screened" color="var(--amber)" onClick={()=>navigate('/screening')}/>
      </div>

      <div className="dash-grid">
        {/* Availability donut + breakdown */}
        <div className="card">
          <div className="card-title">Availability Overview</div>
          <div style={{display:'flex',alignItems:'center',gap:'24px'}}>
            <div style={{width:130,height:130,flexShrink:0}}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={availData} cx="50%" cy="50%" innerRadius={38} outerRadius={56} dataKey="value" strokeWidth={0}>
                    {availData.map((e,i)=><Cell key={i} fill={e.color}/>)}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div style={{flex:1}}>
              {availData.map(d=>(
                <div key={d.name} style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'7px 0',borderBottom:'1px solid var(--border)'}}>
                  <div style={{display:'flex',alignItems:'center',gap:'8px'}}>
                    <div style={{width:'8px',height:'8px',borderRadius:'50%',background:d.color}}/>
                    <span style={{fontSize:'13px',color:'var(--text2)',fontWeight:'500'}}>{d.name}</span>
                  </div>
                  <span style={{fontSize:'14px',fontWeight:'700',color:d.color}}>{d.value.toLocaleString()}</span>
                </div>
              ))}
              <div style={{marginTop:'12px',padding:'10px 12px',background:'var(--blue-l)',borderRadius:'9px',border:'1px solid var(--blue-m)'}}>
                <span style={{fontSize:'12px',color:'var(--blue)',fontWeight:'600'}}>{availPct}% currently available</span>
              </div>
            </div>
          </div>
        </div>

        {/* Top positions bar */}
        <div className="card">
          <div className="card-title">Top Positions</div>
          {positions.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={positions.slice(0,7)} layout="vertical" margin={{left:0,right:16,top:0,bottom:0}}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--border)"/>
                <XAxis type="number" tick={{fontSize:11,fill:'var(--text4)'}} tickLine={false} axisLine={false}/>
                <YAxis type="category" dataKey="name" tick={{fontSize:11,fill:'var(--text2)'}} tickLine={false} axisLine={false} width={120}/>
                <Tooltip contentStyle={{background:'var(--surface)',border:'1px solid var(--border)',borderRadius:'9px',boxShadow:'var(--sh-md)',fontSize:'13px'}} cursor={{fill:'var(--blue-l)'}}/>
                <Bar dataKey="count" fill="var(--blue)" radius={[0,4,4,0]} barSize={12}/>
              </BarChart>
            </ResponsiveContainer>
          ) : <div className="empty-state"><div className="empty-title">No data yet</div></div>}
        </div>

        {/* Certifications breakdown */}
        <div className="card">
          <div className="card-title">Certifications Breakdown</div>
          {certData.length > 0 ? (
            certData.map(d => (
              <div key={d.name} className="bar-row">
                <span className="bar-label">{d.name}</span>
                <div className="bar-track"><div className="bar-fill" style={{width:`${Math.round(d.count/Math.max(certData[0]?.count,1)*100)}%`,background:'var(--purple)'}}/></div>
                <span className="bar-count">{d.count}</span>
              </div>
            ))
          ) : (
            <div style={{display:'flex',flexDirection:'column',gap:'8px'}}>
              {CERT_KEYS.slice(0,8).map(k=><div key={k} className="skeleton" style={{height:'20px'}}/>)}
            </div>
          )}
        </div>

        {/* Top locations */}
        <div className="card">
          <div className="card-title" style={{display:'flex',alignItems:'center',gap:'6px'}}><MapPin size={13}/> Top Locations</div>
          {locations.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={locations.slice(0,7)} margin={{left:0,right:16,top:0,bottom:0}}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)"/>
                <XAxis dataKey="name" tick={{fontSize:10,fill:'var(--text3)'}} tickLine={false} axisLine={false}/>
                <YAxis tick={{fontSize:11,fill:'var(--text4)'}} tickLine={false} axisLine={false}/>
                <Tooltip contentStyle={{background:'var(--surface)',border:'1px solid var(--border)',borderRadius:'9px',boxShadow:'var(--sh-md)',fontSize:'13px'}} cursor={{fill:'var(--teal-l)'}}/>
                <Bar dataKey="count" fill="var(--teal)" radius={[4,4,0,0]} barSize={24}/>
              </BarChart>
            </ResponsiveContainer>
          ) : <div className="empty-state"><div className="empty-title">No data yet</div></div>}
        </div>
      </div>
    </div>
  )
}
