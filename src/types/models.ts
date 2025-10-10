import { ObjectId } from 'mongodb'

// 包裹狀態
export type ParcelStatus = 
  | 'ARRIVED' 
  | 'NOTIFIED' 
  | 'SIGNED' 
  | 'RETURN_REQUESTED' 
  | 'RETURNED'

// 事件類型
export type EventType = 
  | 'ARRIVED' 
  | 'NOTIFIED' 
  | 'SIGNED' 
  | 'RETURN_REQUESTED' 
  | 'RETURNED' 
  | 'INTAKE_REVIEW_REQUIRED'

// 通知渠道
export type NotificationChannel = 
  | 'EMAIL' 
  | 'LINE_MESSAGING' 
  | 'LINE_NOTIFY'

// 戶別（Unit）
export interface Unit {
  _id?: ObjectId
  unitCode: string // 唯一識別碼
  address: string
  building?: string
  floor?: string
  room?: string
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

// 住戶（Resident）
export interface Resident {
  _id?: ObjectId
  unitId: ObjectId // 關聯到 Unit
  displayName: string
  surname: string
  phoneLast4?: string
  email?: string
  lineUserId?: string
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

// 包裹（Parcel）
export interface Parcel {
  _id?: ObjectId
  unitId: ObjectId // 必填：所屬戶別
  residentId?: ObjectId // 選填：特定住戶
  arrivedAt: Date
  carrier?: string
  trackingNumbers: string[]
  quantity: number
  status: ParcelStatus
  recipientHint?: string
  notes?: string
  createdAt: Date
  updatedAt: Date
}

// 包裹事件流
export interface ParcelEvent {
  _id?: ObjectId
  parcelId: ObjectId
  type: EventType
  actorId?: string
  payload?: Record<string, unknown>
  createdAt: Date
}

// 退貨
export interface Return {
  _id?: ObjectId
  parcelId: ObjectId
  reason: string
  carrier?: string
  returnTracking?: string
  createdBy: string
  createdAt: Date
  closedAt?: Date
}

// 公告
export interface Announcement {
  _id?: ObjectId
  content: string
  pinned: boolean
  createdBy: string
  createdAt: Date
  expiresAt?: Date
}

// 通知端點
export interface NotificationEndpoint {
  _id?: ObjectId
  residentId?: ObjectId
  unitId?: ObjectId
  groupId?: string
  channel: NotificationChannel
  address: string // email 或 line id
  active: boolean
  createdAt: Date
  updatedAt: Date
}

// 住戶偏好設定
export interface ResidentPreference {
  _id?: ObjectId
  residentId: ObjectId
  channel: NotificationChannel
  enabled: boolean
  createdAt: Date
  updatedAt: Date
}

// 通知日誌
export interface NotificationLog {
  _id?: ObjectId
  parcelId?: ObjectId
  channel: NotificationChannel
  address: string
  status: string
  error?: string
  sentAt: Date
}

// 包裹每日彙總
export interface ParcelDailyAgg {
  _id?: ObjectId
  date: Date
  unitId: ObjectId
  arrivedCount: number
  signedCount: number
  returnCount: number
  medianPickupLatency?: number // 分鐘
  createdAt: Date
  updatedAt: Date
}


