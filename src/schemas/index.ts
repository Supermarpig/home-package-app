// 統一匯出所有 schemas
export * from "./parcel"
export * from "./unit"
export * from "./announcement"
export * from "./notification"

// 通用驗證 schemas
import { z } from "zod"

// 分頁查詢驗證
export const PaginationSchema = z.object({
  page: z.number().int().min(1).default(1),
  limit: z.number().int().min(1).max(100).default(20),
  cursor: z.string().optional(),
})

export type PaginationForm = z.infer<typeof PaginationSchema>

// 日期範圍查詢驗證
export const DateRangeSchema = z.object({
  startDate: z.date().optional(),
  endDate: z.date().optional(),
})

export type DateRangeForm = z.infer<typeof DateRangeSchema>

// 篩選查詢驗證
export const FilterSchema = z.object({
  status: z.string().optional(),
  unitId: z.string().optional(),
  carrier: z.string().optional(),
  building: z.string().optional(),
})

export type FilterForm = z.infer<typeof FilterSchema>

// 搜尋查詢驗證
export const SearchSchema = z.object({
  query: z.string().optional(),
  searchType: z.enum(["all", "tracking", "recipient", "notes"]).default("all"),
})

export type SearchForm = z.infer<typeof SearchSchema>

