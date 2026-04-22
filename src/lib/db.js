// Unified API - uses Supabase when configured, localStorage otherwise
import { isConfigured, candidatesApi, screeningsApi, historyApi, auditApi, usersApi, aiSearchApi, toDb, fromDb } from './supabase'
import { localCandidatesApi, localScreeningsApi, localHistoryApi, localAuditApi, localUsersApi, localAuthApi } from './localStore'

export const DB_MODE = isConfigured ? 'supabase' : 'local'

export const db = {
  candidates: isConfigured ? candidatesApi : localCandidatesApi,
  screenings: isConfigured ? screeningsApi : localScreeningsApi,
  history: isConfigured ? historyApi : localHistoryApi,
  audit: isConfigured ? auditApi : localAuditApi,
  users: isConfigured ? usersApi : localUsersApi,
  ai: aiSearchApi,
}

export { isConfigured, toDb, fromDb }
