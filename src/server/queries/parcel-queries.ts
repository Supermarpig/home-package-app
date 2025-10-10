"use server"

import { getDatabase, Collections } from "@/lib/mongodb"
import { ObjectId } from "mongodb"
import type { Parcel } from "@/types/models"

// 查詢選項
interface QueryOptions {
  unitId?: string
  residentId?: string
  status?: string | string[]
  dateFrom?: Date
  dateTo?: Date
  limit?: number
  skip?: number
  sortBy?: "arrivedAt" | "updatedAt"
  sortOrder?: "asc" | "desc"
}

// 查詢結果
interface QueryResult<T> {
  data: T[]
  total: number
  hasMore: boolean
}

/**
 * 查詢包裹列表
 */
export async function queryParcels(options: QueryOptions = {}): Promise<QueryResult<Parcel>> {
  const db = await getDatabase()
  
  const {
    unitId,
    residentId,
    status,
    dateFrom,
    dateTo,
    limit = 20,
    skip = 0,
    sortBy = "arrivedAt",
    sortOrder = "desc",
  } = options

  // 建構查詢條件
  const filter: Record<string, unknown> = {}

  if (unitId) {
    filter.unitId = new ObjectId(unitId)
  }

  if (residentId) {
    filter.residentId = new ObjectId(residentId)
  }

  if (status) {
    filter.status = Array.isArray(status) ? { $in: status } : status
  }

  if (dateFrom || dateTo) {
    filter.arrivedAt = {}
    if (dateFrom) {
      (filter.arrivedAt as Record<string, unknown>).$gte = dateFrom
    }
    if (dateTo) {
      (filter.arrivedAt as Record<string, unknown>).$lte = dateTo
    }
  }

  // 執行查詢
  const [data, total] = await Promise.all([
    db.collection(Collections.PARCELS)
      .find(filter)
      .sort({ [sortBy]: sortOrder === "asc" ? 1 : -1 })
      .skip(skip)
      .limit(limit + 1) // 多查一筆來判斷是否有下一頁
      .toArray() as Promise<Parcel[]>,
    db.collection(Collections.PARCELS).countDocuments(filter),
  ])

  const hasMore = data.length > limit
  if (hasMore) {
    data.pop() // 移除多查的那筆
  }

  return {
    data,
    total,
    hasMore,
  }
}

/**
 * 查詢今日包裹
 */
export async function getTodayParcels(options: Omit<QueryOptions, "dateFrom" | "dateTo"> = {}) {
  const todayStart = new Date()
  todayStart.setHours(0, 0, 0, 0)

  const todayEnd = new Date()
  todayEnd.setHours(23, 59, 59, 999)

  return queryParcels({
    ...options,
    dateFrom: todayStart,
    dateTo: todayEnd,
  })
}

/**
 * 查詢未簽收包裹
 */
export async function getUnsignedParcels(options: Omit<QueryOptions, "status"> = {}) {
  return queryParcels({
    ...options,
    status: ["ARRIVED", "NOTIFIED"],
  })
}

/**
 * 取得包裹詳情（含關聯資料）
 */
export async function getParcelDetail(parcelId: string) {
  const db = await getDatabase()

  const parcel = await db.collection(Collections.PARCELS).findOne({
    _id: new ObjectId(parcelId),
  })

  if (!parcel) {
    return null
  }

  // 取得關聯資料
  const [unit, resident, events, returns] = await Promise.all([
    db.collection(Collections.UNITS).findOne({ _id: parcel.unitId }),
    parcel.residentId
      ? db.collection(Collections.RESIDENTS).findOne({ _id: parcel.residentId })
      : null,
    db.collection(Collections.PARCEL_EVENTS)
      .find({ parcelId: parcel._id })
      .sort({ createdAt: -1 })
      .toArray(),
    db.collection(Collections.RETURNS)
      .find({ parcelId: parcel._id })
      .sort({ createdAt: -1 })
      .toArray(),
  ])

  return {
    ...parcel,
    unit,
    resident,
    events,
    returns,
  }
}

/**
 * 查詢包裹統計
 */
export async function getParcelStats(unitId?: string) {
  const db = await getDatabase()

  const todayStart = new Date()
  todayStart.setHours(0, 0, 0, 0)

  const filter: Record<string, unknown> = {
    arrivedAt: { $gte: todayStart },
  }

  if (unitId) {
    filter.unitId = new ObjectId(unitId)
  }

  // 使用聚合查詢統計
  const stats = await db.collection(Collections.PARCELS).aggregate([
    { $match: filter },
    {
      $group: {
        _id: "$status",
        count: { $sum: 1 },
      },
    },
  ]).toArray()

  const result = {
    arrived: 0,
    notified: 0,
    signed: 0,
    returnRequested: 0,
    returned: 0,
    total: 0,
  }

  stats.forEach(stat => {
    const count = stat.count
    result.total += count

    switch (stat._id) {
      case "ARRIVED":
        result.arrived = count
        break
      case "NOTIFIED":
        result.notified = count
        break
      case "SIGNED":
        result.signed = count
        break
      case "RETURN_REQUESTED":
        result.returnRequested = count
        break
      case "RETURNED":
        result.returned = count
        break
    }
  })

  return result
}


