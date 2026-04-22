import { createContext, useContext } from 'react'
import { db } from '../lib/db'

const AuditContext = createContext(null)

export function AuditProvider({ children }) {
  const log = (action, details, userId, userName) => {
    db.audit.log(action, details, userId, userName).catch(()=>{})
  }
  return <AuditContext.Provider value={{ log }}>{children}</AuditContext.Provider>
}
export function useAudit() { return useContext(AuditContext) }
