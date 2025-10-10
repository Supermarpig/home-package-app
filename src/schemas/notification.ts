import { z } from "zod"

// 通知綁定表單驗證
export const NotificationBindingSchema = z.object({
  channel: z.enum(["EMAIL", "LINE_MESSAGING", "LINE_NOTIFY"]),
  address: z.string().min(1, "通知地址不能為空"),
  enabled: z.boolean().default(true),
})

export type NotificationBindingForm = z.infer<typeof NotificationBindingSchema>

// Email 綁定表單驗證
export const EmailBindingSchema = z.object({
  email: z.string().email("請輸入有效的電子郵件"),
  enabled: z.boolean().default(true),
})

export type EmailBindingForm = z.infer<typeof EmailBindingSchema>

// LINE 綁定表單驗證
export const LineBindingSchema = z.object({
  lineUserId: z.string().min(1, "LINE 使用者 ID 不能為空"),
  enabled: z.boolean().default(true),
})

export type LineBindingForm = z.infer<typeof LineBindingSchema>

// 通知偏好設定表單驗證
export const NotificationPreferenceSchema = z.object({
  arrivalNotification: z.boolean().default(true),
  signNotification: z.boolean().default(true),
  returnNotification: z.boolean().default(true),
  quietHours: z.object({
    enabled: z.boolean().default(false),
    start: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, "請輸入有效的時間格式 (HH:MM)"),
    end: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, "請輸入有效的時間格式 (HH:MM)"),
  }).optional(),
})

export type NotificationPreferenceForm = z.infer<typeof NotificationPreferenceSchema>

