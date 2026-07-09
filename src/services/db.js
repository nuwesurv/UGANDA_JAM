import { openDB } from 'idb'

const DB_NAME = 'ugandajam'
const STORE = 'sessions'

let dbPromise = null

function getDB() {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE)) {
          const store = db.createObjectStore(STORE, { keyPath: 'id' })
          store.createIndex('startTime', 'startTime')
        }
      },
    })
  }
  return dbPromise
}

export async function saveSession(session) {
  const db = await getDB()
  await db.put(STORE, session)
}

export async function getAllSessions() {
  const db = await getDB()
  const all = await db.getAll(STORE)
  return all.sort((a, b) => b.startTime - a.startTime)
}

export async function getSession(id) {
  const db = await getDB()
  return db.get(STORE, id)
}

export async function deleteSession(id) {
  const db = await getDB()
  await db.delete(STORE, id)
}
