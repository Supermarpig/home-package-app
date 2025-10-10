import { MongoClient, Db } from 'mongodb'

if (!process.env.MONGODB_URI) {
  throw new Error('請在環境變數中設定 MONGODB_URI')
}

const uri = process.env.MONGODB_URI
const options = {}

let client: MongoClient
let clientPromise: Promise<MongoClient>

if (process.env.NODE_ENV === 'development') {
  // 在開發環境使用全域變數來避免熱重載時建立多個連線
  const globalWithMongo = global as typeof globalThis & {
    _mongoClientPromise?: Promise<MongoClient>
  }

  if (!globalWithMongo._mongoClientPromise) {
    client = new MongoClient(uri, options)
    globalWithMongo._mongoClientPromise = client.connect()
  }
  clientPromise = globalWithMongo._mongoClientPromise
} else {
  // 在生產環境直接建立連線
  client = new MongoClient(uri, options)
  clientPromise = client.connect()
}

export default clientPromise

// 取得資料庫實例
export async function getDatabase(): Promise<Db> {
  const client = await clientPromise
  return client.db('home-package-app')
}

// 集合名稱常數
export const Collections = {
  UNITS: 'units',
  RESIDENTS: 'residents',
  PARCELS: 'parcels',
  PARCEL_EVENTS: 'parcel_events',
  RETURNS: 'returns',
  ANNOUNCEMENTS: 'announcements',
  NOTIFICATION_ENDPOINTS: 'notification_endpoints',
  RESIDENT_PREFERENCES: 'resident_preferences',
  NOTIFICATION_LOGS: 'notification_logs',
  PARCEL_DAILY_AGGS: 'parcel_daily_aggs',
} as const


