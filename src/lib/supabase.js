import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || ''
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || ''

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { persistSession: true, autoRefreshToken: true },
})

export const isConfigured = !!(SUPABASE_URL && SUPABASE_ANON_KEY && SUPABASE_URL !== 'https://your-project.supabase.co')

// ─── Candidates ──────────────────────────────────────────────────────────────
export const candidatesApi = {
  async getAll() {
    const { data, error } = await supabase.from('candidates').select('*').order('last_updated', { ascending: false })
    if (error) throw error
    return data || []
  },

  async getById(id) {
    const { data, error } = await supabase.from('candidates').select('*').eq('id', id).single()
    if (error) throw error
    return data
  },

  async create(candidate) {
    const row = toDb(candidate)
    const { data, error } = await supabase.from('candidates').insert([row]).select().single()
    if (error) throw error
    return fromDb(data)
  },

  async update(id, updates) {
    const row = { ...toDb(updates), last_updated: new Date().toISOString().split('T')[0] }
    const { data, error } = await supabase.from('candidates').update(row).eq('id', id).select().single()
    if (error) throw error
    return fromDb(data)
  },

  async delete(id) {
    const { error } = await supabase.from('candidates').delete().eq('id', id)
    if (error) throw error
  },

  async bulkInsert(rows) {
    const CHUNK = 500
    let total = 0
    for (let i = 0; i < rows.length; i += CHUNK) {
      const chunk = rows.slice(i, i + CHUNK).map(toDb)
      const { data, error } = await supabase.from('candidates').insert(chunk).select('id')
      if (error) throw error
      total += data.length
    }
    return total
  },

  async bulkUpdate(ids, updates) {
    const CHUNK = 500
    const row = { ...toDb(updates), last_updated: new Date().toISOString().split('T')[0] }
    for (let i = 0; i < ids.length; i += CHUNK) {
      const { error } = await supabase.from('candidates').update(row).in('id', ids.slice(i, i + CHUNK))
      if (error) throw error
    }
  },

  async bulkDelete(ids) {
    const CHUNK = 500
    for (let i = 0; i < ids.length; i += CHUNK) {
      const { error } = await supabase.from('candidates').delete().in('id', ids.slice(i, i + CHUNK))
      if (error) throw error
    }
  },

  async search(query, filters = {}, sort = { field: 'last_updated', dir: 'desc' }, page = 1, pageSize = 50) {
    let q = supabase.from('candidates').select('*', { count: 'exact' })
    if (query) {
      q = q.or(`first_name.ilike.%${query}%,last_name.ilike.%${query}%,email.ilike.%${query}%,phone.ilike.%${query}%,position.ilike.%${query}%,location.ilike.%${query}%,comments_notes.ilike.%${query}%,inspector_type.ilike.%${query}%`)
    }
    Object.entries(filters).forEach(([key, val]) => {
      if (val === '' || val === null || val === undefined) return
      if (val === true) q = q.eq(key, true)
      else if (val === false) q = q.eq(key, false)
      else q = q.ilike(key, `%${val}%`)
    })
    const from = (page - 1) * pageSize
    const col = camelToSnake(sort.field)
    q = q.order(col, { ascending: sort.dir === 'asc' }).range(from, from + pageSize - 1)
    const { data, error, count } = await q
    if (error) throw error
    return { data: (data || []).map(fromDb), count: count || 0 }
  },

  async getStats() {
    const [total, available, screened, p1, contractors, employees] = await Promise.all([
      supabase.from('candidates').select('id', { count: 'exact', head: true }),
      supabase.from('candidates').select('id', { count: 'exact', head: true }).eq('available_yes_no', 'Yes'),
      supabase.from('candidates').select('id', { count: 'exact', head: true }).eq('technical_screening', 'Completed'),
      supabase.from('candidates').select('id', { count: 'exact', head: true }).eq('priority', '1'),
      supabase.from('candidates').select('id', { count: 'exact', head: true }).eq('contractor_employee', 'Contractor'),
      supabase.from('candidates').select('id', { count: 'exact', head: true }).eq('contractor_employee', 'Employee'),
    ])
    return {
      total: total.count || 0, available: available.count || 0,
      screened: screened.count || 0, p1: p1.count || 0,
      contractors: contractors.count || 0, employees: employees.count || 0,
    }
  },

  async getPositionCounts() {
    const { data, error } = await supabase.from('candidates').select('position').not('position', 'is', null)
    if (error) throw error
    const counts = {}
    data.forEach(r => { if (r.position) counts[r.position] = (counts[r.position] || 0) + 1 })
    return Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 10)
  },

  async getLocationCounts() {
    const { data, error } = await supabase.from('candidates').select('location').not('location', 'is', null)
    if (error) throw error
    const counts = {}
    data.forEach(r => { if (r.location) counts[r.location] = (counts[r.location] || 0) + 1 })
    return Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 8)
  },
}

// ─── Screenings ──────────────────────────────────────────────────────────────
export const screeningsApi = {
  async getByCandidateId(candidateId) {
    const { data, error } = await supabase.from('screenings').select('*').eq('candidate_id', candidateId).order('created_at', { ascending: false })
    if (error) throw error
    return data || []
  },
  async upsert(screening) {
    const { data, error } = await supabase.from('screenings').upsert(screening).select().single()
    if (error) throw error
    return data
  },
  async getCount() {
    const { count } = await supabase.from('screenings').select('id', { count: 'exact', head: true })
    return count || 0
  },
}

// ─── Candidate History ────────────────────────────────────────────────────────
export const historyApi = {
  async add(candidateId, action, oldData, newData, userId) {
    await supabase.from('candidate_history').insert([{
      candidate_id: candidateId, action,
      old_data: oldData ? JSON.stringify(oldData) : null,
      new_data: newData ? JSON.stringify(newData) : null,
      user_id: userId, created_at: new Date().toISOString(),
    }])
  },
  async getByCandidateId(candidateId) {
    const { data, error } = await supabase.from('candidate_history').select('*').eq('candidate_id', candidateId).order('created_at', { ascending: false }).limit(100)
    if (error) throw error
    return data || []
  },
}

// ─── Audit Logs ───────────────────────────────────────────────────────────────
export const auditApi = {
  async log(action, details, userId, userName) {
    await supabase.from('audit_logs').insert([{
      action, details, user_id: userId, user_name: userName,
      created_at: new Date().toISOString(),
    }])
  },
  async getAll(filters = {}, page = 1, pageSize = 100) {
    let q = supabase.from('audit_logs').select('*', { count: 'exact' })
    if (filters.action) q = q.eq('action', filters.action)
    if (filters.search) q = q.ilike('details', `%${filters.search}%`)
    const from = (page - 1) * pageSize
    q = q.order('created_at', { ascending: false }).range(from, from + pageSize - 1)
    const { data, error, count } = await q
    if (error) throw error
    return { data: data || [], count: count || 0 }
  },
  async clearAll() {
    await supabase.from('audit_logs').delete().neq('id', '00000000-0000-0000-0000-000000000000')
  },
}

// ─── User Profiles ────────────────────────────────────────────────────────────
export const usersApi = {
  async getAll() {
    const { data, error } = await supabase.from('user_profiles').select('*').order('created_at')
    if (error) throw error
    return data || []
  },
  async upsert(profile) {
    const { data, error } = await supabase.from('user_profiles').upsert(profile, { onConflict: 'id' }).select().single()
    if (error) throw error
    return data
  },
}

// ─── AI Smart Search via Anthropic ───────────────────────────────────────────
export const aiSearchApi = {
  async search(prompt, candidates) {
    const ANTHROPIC_KEY = import.meta.env.VITE_ANTHROPIC_KEY || ''
    if (!ANTHROPIC_KEY) throw new Error('VITE_ANTHROPIC_KEY not configured')

    // Build a compact summary of candidates for the AI
    const summary = candidates.slice(0, 800).map(c => ({
      id: c.id,
      name: `${c.firstName} ${c.lastName}`,
      position: c.position || '',
      location: c.location || '',
      available: c.availableYesNo,
      certs: [
        c.cwb1 && 'CWB1', c.cwb2 && 'CWB2', c.cwb3 && 'CWB3',
        c.api510 && 'API510', c.api570 && 'API570', c.api571 && 'API571',
        c.api580 && 'API580', c.api650 && 'API650', c.api653 && 'API653',
        c.api1104 && 'API1104', c.api1169 && 'API1169',
        c.nace1 && 'NACE1', c.nace2 && 'NACE2',
        c.csaZ662 && 'CSAZ662', c.asmeB313 && 'ASMEB313',
        c.ndtNde && 'NDT',
      ].filter(Boolean).join(','),
      inspectorType: c.inspectorType || '',
      comments: (c.commentsNotes || '').slice(0, 120),
      qc: c.qc, qa: !!c.qa, experience: c.experience || '',
      phone: c.phone || '', email: c.email || '',
      contractorRate: c.contractorRates || '',
    }))

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': ANTHROPIC_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({
        model: 'claude-opus-4-5',
        max_tokens: 2000,
        system: `You are an expert HR recruiter assistant for an oil & gas inspection company. You have access to a candidate database. Your job is to find the BEST matching candidates for a given requirement.

CANDIDATE DATABASE (${candidates.length} total, showing first ${summary.length}):
${JSON.stringify(summary, null, 0)}

Rules:
- Civil candidate = anyone with "civil" in position, inspectorType, comments, or who has civil engineering background
- CWB = Canadian Welding Bureau certification levels 1/2/3
- ABSA = Alberta Boilers Safety Association; in-service inspectors typically have API510/API570
- Return ONLY a JSON object, no markdown, no explanation outside the JSON
- Format: { "summary": "1-2 sentence summary of what you found", "available": [array of candidate IDs ranked best first], "notAvailable": [array of candidate IDs], "reasoning": "brief explanation of matching logic used" }`,
        messages: [{ role: 'user', content: `Find candidates matching this requirement: "${prompt}"` }],
      }),
    })

    if (!response.ok) throw new Error(`AI API error: ${response.status}`)
    const result = await response.json()
    const text = result.content?.[0]?.text || '{}'
    const clean = text.replace(/```json|```/g, '').trim()
    return JSON.parse(clean)
  },
}

// ─── Field mapping helpers ────────────────────────────────────────────────────
function camelToSnake(str) {
  return str.replace(/[A-Z]/g, l => `_${l.toLowerCase()}`)
}

function snakeToCamel(str) {
  return str.replace(/_([a-z])/g, (_, l) => l.toUpperCase())
}

export function toDb(obj) {
  const result = {}
  Object.entries(obj).forEach(([k, v]) => {
    if (k === 'id') { result.id = v; return }
    result[camelToSnake(k)] = v
  })
  return result
}

export function fromDb(obj) {
  if (!obj) return null
  const result = {}
  Object.entries(obj).forEach(([k, v]) => {
    result[snakeToCamel(k)] = v
  })
  return result
}
