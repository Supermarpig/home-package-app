import { getDatabase, Collections } from './mongodb'

/**
 * 初始化資料庫索引
 * 這個函數應該在應用啟動時執行一次
 */
export async function initializeDatabase() {
  const db = await getDatabase()

  // Units 集合索引
  await db.collection(Collections.UNITS).createIndexes([
    { key: { unitCode: 1 }, unique: true },
    { key: { isActive: 1 } },
    { key: { building: 1, floor: 1, room: 1 } },
  ])

  // Residents 集合索引
  await db.collection(Collections.RESIDENTS).createIndexes([
    { key: { unitId: 1 } },
    { key: { surname: 1 } },
    { key: { phoneLast4: 1 } },
    { key: { email: 1 } },
    { key: { lineUserId: 1 } },
    { key: { isActive: 1 } },
    { key: { unitId: 1, surname: 1, phoneLast4: 1 } },
  ])

  // Parcels 集合索引
  await db.collection(Collections.PARCELS).createIndexes([
    { key: { unitId: 1, arrivedAt: -1 } },
    { key: { residentId: 1, arrivedAt: -1 } },
    { key: { status: 1, arrivedAt: -1 } },
    { key: { trackingNumbers: 1 } },
    { key: { arrivedAt: -1 } },
  ])

  // ParcelEvents 集合索引
  await db.collection(Collections.PARCEL_EVENTS).createIndexes([
    { key: { parcelId: 1, createdAt: -1 } },
    { key: { type: 1, createdAt: -1 } },
  ])

  // Returns 集合索引
  await db.collection(Collections.RETURNS).createIndexes([
    { key: { parcelId: 1 } },
    { key: { createdAt: -1 } },
    { key: { closedAt: 1 } },
  ])

  // Announcements 集合索引
  await db.collection(Collections.ANNOUNCEMENTS).createIndexes([
    { key: { pinned: -1, createdAt: -1 } },
    { key: { expiresAt: 1 } },
  ])

  // NotificationEndpoints 集合索引
  await db.collection(Collections.NOTIFICATION_ENDPOINTS).createIndexes([
    { key: { residentId: 1 } },
    { key: { unitId: 1 } },
    { key: { channel: 1 } },
    { key: { active: 1 } },
  ])

  // ResidentPreferences 集合索引
  await db.collection(Collections.RESIDENT_PREFERENCES).createIndexes([
    { key: { residentId: 1, channel: 1 }, unique: true },
  ])

  // NotificationLogs 集合索引
  await db.collection(Collections.NOTIFICATION_LOGS).createIndexes([
    { key: { parcelId: 1, sentAt: -1 } },
    { key: { sentAt: -1 } },
    { key: { status: 1, sentAt: -1 } },
  ])

  // ParcelDailyAggs 集合索引
  await db.collection(Collections.PARCEL_DAILY_AGGS).createIndexes([
    { key: { date: 1, unitId: 1 }, unique: true },
    { key: { date: -1 } },
    { key: { unitId: 1, date: -1 } },
  ])

  console.log('✅ 資料庫索引初始化完成')
}


