import { getDatabase, Collections } from '../lib/mongodb'
import { initializeDatabase } from '../lib/db-init'
import type { Unit, Resident, Announcement } from '../types/models'

async function seed() {
  console.log('🌱 開始種子資料...')

  try {
    const db = await getDatabase()

    // 先初始化索引
    await initializeDatabase()

    // 清空現有資料（僅開發環境）
    if (process.env.NODE_ENV === 'development') {
      console.log('🗑️  清空現有資料...')
      await db.collection(Collections.UNITS).deleteMany({})
      await db.collection(Collections.RESIDENTS).deleteMany({})
      await db.collection(Collections.PARCELS).deleteMany({})
      await db.collection(Collections.PARCEL_EVENTS).deleteMany({})
      await db.collection(Collections.RETURNS).deleteMany({})
      await db.collection(Collections.ANNOUNCEMENTS).deleteMany({})
      await db.collection(Collections.NOTIFICATION_ENDPOINTS).deleteMany({})
      await db.collection(Collections.RESIDENT_PREFERENCES).deleteMany({})
      await db.collection(Collections.NOTIFICATION_LOGS).deleteMany({})
      await db.collection(Collections.PARCEL_DAILY_AGGS).deleteMany({})
    }

    // 建立戶別
    console.log('🏠 建立戶別...')
    const units: Unit[] = [
      {
        unitCode: 'A-12F-3',
        address: '台北市信義區信義路五段7號12樓之3',
        building: 'A棟',
        floor: '12F',
        room: '3',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        unitCode: 'A-12F-4',
        address: '台北市信義區信義路五段7號12樓之4',
        building: 'A棟',
        floor: '12F',
        room: '4',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        unitCode: 'B-5F-2',
        address: '台北市信義區信義路五段7號B棟5樓之2',
        building: 'B棟',
        floor: '5F',
        room: '2',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        unitCode: 'B-5F-3',
        address: '台北市信義區信義路五段7號B棟5樓之3',
        building: 'B棟',
        floor: '5F',
        room: '3',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        unitCode: 'C-1F-1',
        address: '台北市信義區信義路五段7號C棟1樓之1',
        building: 'C棟',
        floor: '1F',
        room: '1',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]

    const unitResult = await db.collection(Collections.UNITS).insertMany(units)
    const unitIds = Object.values(unitResult.insertedIds)
    console.log(`✅ 建立了 ${unitIds.length} 個戶別`)

    // 建立住戶
    console.log('👥 建立住戶...')
    const residents: Resident[] = [
      // A-12F-3 的住戶
      {
        unitId: unitIds[0],
        displayName: '王小明',
        surname: '王',
        phoneLast4: '1234',
        email: 'wang@example.com',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        unitId: unitIds[0],
        displayName: '王美麗',
        surname: '王',
        phoneLast4: '5678',
        email: 'wang.mei@example.com',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      // A-12F-4 的住戶
      {
        unitId: unitIds[1],
        displayName: '李大華',
        surname: '李',
        phoneLast4: '9876',
        email: 'li@example.com',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      // B-5F-2 的住戶
      {
        unitId: unitIds[2],
        displayName: '陳志明',
        surname: '陳',
        phoneLast4: '4321',
        email: 'chen@example.com',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        unitId: unitIds[2],
        displayName: '陳美玲',
        surname: '陳',
        phoneLast4: '8765',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      // B-5F-3 的住戶
      {
        unitId: unitIds[3],
        displayName: '林小芳',
        surname: '林',
        phoneLast4: '1111',
        email: 'lin@example.com',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      // C-1F-1 的住戶
      {
        unitId: unitIds[4],
        displayName: '張三',
        surname: '張',
        phoneLast4: '2222',
        email: 'zhang@example.com',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]

    const residentResult = await db.collection(Collections.RESIDENTS).insertMany(residents)
    console.log(`✅ 建立了 ${Object.keys(residentResult.insertedIds).length} 位住戶`)

    // 建立公告
    console.log('📢 建立公告...')
    const announcements: Announcement[] = [
      {
        content: '歡迎使用包裹收發系統！系統已正式上線，所有住戶都可以即時收到包裹到貨通知。',
        pinned: true,
        createdBy: 'system',
        createdAt: new Date(),
      },
      {
        content: '請注意：包裹保管期限為 7 天，逾期未領取將辦理退貨。',
        pinned: false,
        createdBy: 'system',
        createdAt: new Date(),
      },
      {
        content: '本週六（1/15）管理室將進行清潔維護，請住戶盡早領取包裹。',
        pinned: false,
        createdBy: 'system',
        createdAt: new Date(),
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 天後過期
      },
    ]

    const announcementResult = await db.collection(Collections.ANNOUNCEMENTS).insertMany(announcements)
    console.log(`✅ 建立了 ${Object.keys(announcementResult.insertedIds).length} 則公告`)

    console.log('✨ 種子資料建立完成！')
  } catch (error) {
    console.error('❌ 種子資料建立失敗:', error)
    process.exit(1)
  }

  process.exit(0)
}

// 執行種子資料
seed()


