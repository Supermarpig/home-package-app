import { z } from "zod"

// 公告表單驗證
export const AnnouncementSchema = z.object({
  content: z.string().min(1, "公告內容不能為空").max(1000, "公告內容不能超過 1000 字"),
  pinned: z.boolean().default(false),
  expiresAt: z.date().optional(),
})

export type AnnouncementForm = z.infer<typeof AnnouncementSchema>

// 公告編輯表單驗證
export const EditAnnouncementSchema = AnnouncementSchema.extend({
  id: z.string().min(1, "公告 ID 不能為空"),
})

export type EditAnnouncementForm = z.infer<typeof EditAnnouncementSchema>

