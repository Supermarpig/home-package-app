import { z } from "zod"

// 包裹登錄表單驗證
export const ParcelIntakeSchema = z.object({
  unitId: z.string().min(1, "請選擇戶別"),
  quantity: z.number().int().min(1, "件數至少為 1").max(100, "件數不能超過 100"),
  carrier: z.string().optional(),
  trackingNumbers: z.array(z.string().min(1, "追蹤號碼不能為空")).optional(),
  recipientHint: z.string().optional(),
  notes: z.string().optional(),
  notifyNow: z.boolean(),
})

export type ParcelIntakeForm = z.infer<typeof ParcelIntakeSchema>

// 包裹簽收表單驗證
export const SignParcelSchema = z.object({
  parcelId: z.string().min(1, "包裹 ID 不能為空"),
  signer: z.string().min(1, "簽收人不能為空"),
  isProxy: z.boolean().default(false), // 是否代領
  notes: z.string().optional(),
})

export type SignParcelForm = z.infer<typeof SignParcelSchema>

// 批次簽收表單驗證
export const BatchSignSchema = z.object({
  parcelIds: z.array(z.string()).min(1, "請選擇至少一個包裹"),
  signer: z.string().min(1, "簽收人不能為空"),
  isProxy: z.boolean().default(false),
  notes: z.string().optional(),
})

export type BatchSignForm = z.infer<typeof BatchSignSchema>

// 退貨申請表單驗證
export const ReturnRequestSchema = z.object({
  parcelId: z.string().min(1, "包裹 ID 不能為空"),
  reason: z.string().min(1, "請選擇退貨原因"),
  customReason: z.string().optional(),
  carrier: z.string().optional(),
  notes: z.string().optional(),
})

export type ReturnRequestForm = z.infer<typeof ReturnRequestSchema>

// 退貨完成表單驗證
export const MarkReturnedSchema = z.object({
  returnId: z.string().min(1, "退貨 ID 不能為空"),
  returnTracking: z.string().optional(),
  notes: z.string().optional(),
})

export type MarkReturnedForm = z.infer<typeof MarkReturnedSchema>
