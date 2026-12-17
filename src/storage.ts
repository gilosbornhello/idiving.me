import type { Rig } from './diver'
export interface LogEntry {
  id:string
  seconds:number
  depth:number
  date:number
  rig?:Rig
}
export type Journal = {favorites:string[]; logs:LogEntry[]}
const key = 'idiving.me/journal-v1'
export function readJournal(): Journal {
  try {
    const data = JSON.parse(localStorage.getItem(key) || '{}')
    if(Array.isArray(data.favorites) && Array.isArray(data.logs)) return data
  } catch { /* blocked storage */ }
  return {favorites:[], logs:[]}
}
export function writeJournal(j:Journal) {
  try {
    localStorage.setItem(key, JSON.stringify(j))
    return true
  } catch {return false}
}
