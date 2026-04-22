// LocalStorage-backed store — mirrors the Supabase API shape exactly.
// Used automatically when VITE_SUPABASE_URL is not set.
import { CSV_HEADER_MAP, normalizeBool, CANDIDATE_FIELDS } from '../contexts/DataContext'

function uid() { return `${Date.now()}_${Math.random().toString(36).slice(2, 9)}` }
function ls(key) { try { return JSON.parse(localStorage.getItem(key) || 'null') } catch { return null } }
function save(key, val) { try { localStorage.setItem(key, JSON.stringify(val)) } catch { console.warn('localStorage full') } }

const KEYS = { candidates: 'hrmv3_candidates', screenings: 'hrmv3_screenings', history: 'hrmv3_history', audit: 'hrmv3_audit', users: 'hrmv3_users' }

// Seed sample data on first run
function seedCandidates() {
  const existing = ls(KEYS.candidates)
  if (existing) return existing
  const sample = [
    { id: uid(), firstName:'Jeffrey', lastName:'Griffin', phone:'(587)-343-2672', email:'jeff.griffin@industrialmetalwork.com', technicalScreening:'Cancelled', qc:true, cwb2:true, position:'QC Inspector 2', availableYesNo:'Yes', location:'Calgary', lastUpdated:'2026-01-10', priority:'1', nameOfRecruiter:'Priyanka', createdAt: new Date().toISOString() },
    { id: uid(), firstName:'Melford', lastName:'Nwonwu', phone:'(548) 883-3991', email:'melfordbernard@yahoo.com', lastUpdated:'2026-02-04', availableYesNo:'No', technicalScreening:'Completed', cwb2:true, api570:true, asmeB313:true, csa4759:true, asme89:true, employeeRates:'54', csts:true, w:true, h:true, f:true, c:true, skillRating:7, referenceCheck:'Okay', position:'QC Inspector 2', location:'Edmonton', commentsNotes:'Strong welding background. Comprehension concerns noted.', priority:'2', createdAt: new Date().toISOString() },
    { id: uid(), firstName:'Masoud', lastName:'Bagherirad', phone:'(780) 200-2308', email:'masoud.b.rad@gmail.com', location:'Edmonton', availableYesNo:'Yes', technicalScreening:'Completed', qc:true, cwb2:true, asmeB313:true, csa4759:true, experience:'20', csts:true, w:true, h:true, f:true, commentsNotes:'Currently Working with Engrity', position:'QC Inspector 2', pipeline:true, priority:'1', lastUpdated:'2026-04-15', createdAt: new Date().toISOString() },
    { id: uid(), firstName:'Bayo', lastName:'Adeyemo', phone:'(587)-436-2176', email:'badeyemo2000@gmail.com', location:'Calgary', technicalScreening:'Completed', lastUpdated:'2026-02-04', availableYesNo:'No', dateAvailable:'2025-05-06', candidateToCallBack:'Left a voicemail', lead:'QC Lead', qc:true, qa:'QA pipeline', commentsNotes:'Excellent comprehension. Strong QC lead profile.', position:'QC Inspector 2', priority:'2', createdAt: new Date().toISOString() },
    { id: uid(), firstName:'Sarah', lastName:'Mitchell', phone:'(780) 555-0101', email:'s.mitchell@example.com', location:'Edmonton', availableYesNo:'Yes', technicalScreening:'Completed', position:'Civil Inspector', inspectorType:'Civil Inspector', qc:true, cwb1:true, api1169:true, csaZ662:true, experience:'12', contractorRates:'85', commentsNotes:'Civil and structural background. Strong CSA Z662 knowledge.', priority:'1', lastUpdated:'2026-03-20', createdAt: new Date().toISOString() },
    { id: uid(), firstName:'David', lastName:'Okonkwo', phone:'(403) 555-0202', email:'d.okonkwo@example.com', location:'Calgary', availableYesNo:'Yes', technicalScreening:'Completed', position:'QC Inspector 2', cwb2:true, cwb3:true, api510:true, api570:true, nace1:true, inspectorType:'In-service inspection', experience:'15', contractorRates:'95', commentsNotes:'ABSA qualified. Excellent API in-service inspector.', priority:'1', lastUpdated:'2026-04-01', createdAt: new Date().toISOString() },
    { id: uid(), firstName:'Linda', lastName:'Tran', phone:'(587) 555-0303', email:'l.tran@example.com', location:'Fort McMurray', availableYesNo:'No', technicalScreening:'Partial', position:'NDT Technician 1', ndtNde:true, coating:true, nace1:true, nace2:true, inspectorType:'NDT Technician dominant', experience:'8', employeeRates:'65', priority:'2', lastUpdated:'2026-02-15', createdAt: new Date().toISOString() },
    { id: uid(), firstName:'James', lastName:'Kowalski', phone:'(780) 555-0404', email:'j.kowalski@example.com', location:'Sherwood Park', availableYesNo:'Yes', technicalScreening:'Completed', position:'QC Inspector 2', cwb1:true, cwb2:true, api570:true, api571:true, asmeB313:true, qc:true, pipeline:true, experience:'18', contractorRates:'90', priority:'1', lastUpdated:'2026-04-10', createdAt: new Date().toISOString() },
  ]
  save(KEYS.candidates, sample)
  return sample
}

function seedUsers() {
  const existing = ls(KEYS.users)
  if (existing) return existing
  const users = [
    { id:'u1', name:'Admin User', email:'admin@hrm.com', password:'Admin@123', role:'admin', avatar:'AU', active:true, createdAt: new Date().toISOString() },
    { id:'u2', name:'Sarah Manager', email:'manager@hrm.com', password:'Manager@123', role:'manager', avatar:'SM', active:true, createdAt: new Date().toISOString() },
    { id:'u3', name:'Tom Recruiter', email:'recruiter@hrm.com', password:'Recruit@123', role:'recruiter', avatar:'TR', active:true, createdAt: new Date().toISOString() },
    { id:'u4', name:'Jane Viewer', email:'viewer@hrm.com', password:'Viewer@123', role:'viewer', avatar:'JV', active:true, createdAt: new Date().toISOString() },
  ]
  save(KEYS.users, users)
  return users
}

export const localCandidatesApi = {
  getAll() { return seedCandidates() },
  getById(id) { return seedCandidates().find(c => c.id === id) || null },
  create(c) { const n={...c,id:uid(),createdAt:new Date().toISOString(),lastUpdated:new Date().toISOString().split('T')[0]}; const all=[...seedCandidates(),n]; save(KEYS.candidates,all); return n },
  update(id, u) { let upd; const all=seedCandidates().map(c=>{if(c.id!==id)return c; upd={...c,...u,lastUpdated:new Date().toISOString().split('T')[0]}; return upd}); save(KEYS.candidates,all); return upd },
  delete(id) { save(KEYS.candidates, seedCandidates().filter(c=>c.id!==id)) },
  bulkInsert(rows) { const n=rows.map(r=>({...r,id:uid(),createdAt:new Date().toISOString(),lastUpdated:r.lastUpdated||new Date().toISOString().split('T')[0]})); save(KEYS.candidates,[...seedCandidates(),...n]); return n.length },
  bulkUpdate(ids,u) { const all=seedCandidates().map(c=>ids.includes(c.id)?{...c,...u,lastUpdated:new Date().toISOString().split('T')[0]}:c); save(KEYS.candidates,all) },
  bulkDelete(ids) { save(KEYS.candidates,seedCandidates().filter(c=>!ids.includes(c.id))) },
  search(query, filters={}, sort={field:'lastUpdated',dir:'desc'}, page=1, pageSize=50) {
    let res=[...seedCandidates()]
    if(query){const q=query.toLowerCase();res=res.filter(c=>['firstName','lastName','email','phone','position','location','commentsNotes','inspectorType'].some(k=>(c[k]||'').toLowerCase().includes(q)))}
    Object.entries(filters).forEach(([k,v])=>{
      if(v===''||v==null)return
      if(v===true)res=res.filter(c=>c[k]===true||c[k]==='Yes'||c[k]==='yes'||c[k]==='X')
      else if(v==='Yes')res=res.filter(c=>c[k]==='Yes'||c[k]===true)
      else if(v==='No')res=res.filter(c=>c[k]==='No'||c[k]===false||!c[k])
      else res=res.filter(c=>(c[k]||'').toString().toLowerCase().includes(v.toLowerCase()))
    })
    const sf=sort.field; res.sort((a,b)=>{const av=(a[sf]||'').toString().toLowerCase();const bv=(b[sf]||'').toString().toLowerCase();return sort.dir==='asc'?av.localeCompare(bv):bv.localeCompare(av)})
    const count=res.length; const from=(page-1)*pageSize; return{data:res.slice(from,from+pageSize),count}
  },
  getStats() {
    const all=seedCandidates()
    return { total:all.length, available:all.filter(c=>c.availableYesNo==='Yes'||c.availableYesNo===true).length, screened:all.filter(c=>c.technicalScreening==='Completed').length, p1:all.filter(c=>c.priority==='1').length, contractors:all.filter(c=>c.contractorEmployee==='Contractor').length, employees:all.filter(c=>c.contractorEmployee==='Employee').length }
  },
  getPositionCounts() { const all=seedCandidates();const m={};all.forEach(c=>{if(c.position)m[c.position]=(m[c.position]||0)+1});return Object.entries(m).sort((a,b)=>b[1]-a[1]).slice(0,10) },
  getLocationCounts() { const all=seedCandidates();const m={};all.forEach(c=>{if(c.location)m[c.location]=(m[c.location]||0)+1});return Object.entries(m).sort((a,b)=>b[1]-a[1]).slice(0,8) },
}

export const localScreeningsApi = {
  getByCandidateId(id) { return (ls(KEYS.screenings)||[]).filter(s=>s.candidateId===id) },
  upsert(s) { const all=ls(KEYS.screenings)||[]; const idx=all.findIndex(x=>x.id===s.id); if(idx>=0)all[idx]={...all[idx],...s};else all.push({...s,id:uid()}); save(KEYS.screenings,all); return s },
  getCount() { return (ls(KEYS.screenings)||[]).length },
}

export const localHistoryApi = {
  add(candidateId,action,oldData,newData,userId) { const h={id:uid(),candidateId,action,oldData,newData,userId,createdAt:new Date().toISOString()}; const all=[h,...(ls(KEYS.history)||[])].slice(0,5000); save(KEYS.history,all) },
  getByCandidateId(id) { return (ls(KEYS.history)||[]).filter(h=>h.candidateId===id) },
}

export const localAuditApi = {
  log(action,details,userId,userName) { const e={id:uid(),action,details,user_id:userId,user_name:userName,created_at:new Date().toISOString()}; const all=[e,...(ls(KEYS.audit)||[])].slice(0,10000); save(KEYS.audit,all) },
  getAll(filters={},page=1,pageSize=100) { let all=ls(KEYS.audit)||[]; if(filters.action)all=all.filter(l=>l.action===filters.action); if(filters.search)all=all.filter(l=>JSON.stringify(l).toLowerCase().includes(filters.search.toLowerCase())); const count=all.length;const from=(page-1)*pageSize;return{data:all.slice(from,from+pageSize),count} },
  clearAll() { save(KEYS.audit,[]) },
}

export const localUsersApi = {
  getAll() { return seedUsers() },
  upsert(p) { const all=seedUsers(); const idx=all.findIndex(u=>u.id===p.id); if(idx>=0)all[idx]={...all[idx],...p};else all.push({...p,id:uid()}); save(KEYS.users,all); return p },
}

export const localAuthApi = {
  login(email,password) { const u=(seedUsers()).find(u=>u.email.toLowerCase()===email.toLowerCase().trim()&&u.password===password&&u.active!==false); return u||null },
}
