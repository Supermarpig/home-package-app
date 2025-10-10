import { z } from "zod"

// 戶別表單驗證
export const UnitSchema = z.object({
  unitCode: z.string().min(1, "戶別代碼不能為空").max(50, "戶別代碼不能超過 50 字"),
  address: z.string().min(1, "地址不能為空").max(200, "地址不能超過 200 字"),
  building: z.string().optional(),
  floor: z.string().optional(),
  room: z.string().optional(),
  isActive: z.boolean().default(true),
})

export type UnitForm = z.infer<typeof UnitSchema>

// 住戶表單驗證
export const ResidentSchema = z.object({
  unitId: z.string().min(1, "請選擇戶別"),
  displayName: z.string().min(1, "顯示名稱不能為空").max(100, "顯示名稱不能超過 100 字"),
  surname: z.string().min(1, "姓氏不能為空").max(50, "姓氏不能超過 50 字"),
  phoneLast4: z.string().length(4, "手機後四碼必須為 4 位數字").regex(/^\d{4}$/, "手機後四碼必須為數字"),
  email: z.string().email("請輸入有效的電子郵件").optional().or(z.literal("")),
  lineUserId: z.string().optional(),
  isActive: z.boolean().default(true),
})

export type ResidentForm = z.infer<typeof ResidentSchema>

// 住戶搜尋表單驗證
export const ResidentSearchSchema = z.object({
  query: z.string().min(1, "搜尋條件不能為空"),
  searchType: z.enum(["surname", "phone", "displayName"]).default("surname"),
})

export type ResidentSearchForm = z.infer<typeof ResidentSearchSchema>

