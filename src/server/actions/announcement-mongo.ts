"use server"

import { getDatabase, Collections } from "@/lib/mongodb"
import { ObjectId } from "mongodb"
import { AnnouncementSchema, EditAnnouncementSchema } from "@/schemas/announcement"
import type { Announcement } from "@/types/models"
import { revalidatePath } from "next/cache"

// 結果類型定義
type ActionResult<T = unknown> = {
  ok: boolean
  code?: string
  message: string
  data?: T
}

// 建立或更新公告
export async function upsertAnnouncement(formData: FormData): Promise<ActionResult> {
  try {
    const rawData = {
      content: formData.get("content") as string,
      pinned: formData.get("pinned") === "true",
      expiresAt: formData.get("expiresAt") ? new Date(formData.get("expiresAt") as string) : undefined,
    }

    const validatedData = AnnouncementSchema.parse(rawData)
    const db = await getDatabase()

    const now = new Date()

    const announcement: Announcement = {
      content: validatedData.content,
      pinned: validatedData.pinned,
      createdBy: "system", // TODO: 從 session 取得使用者 ID
      createdAt: now,
      expiresAt: validatedData.expiresAt,
    }

    const result = await db.collection(Collections.ANNOUNCEMENTS).insertOne(announcement)

    revalidatePath("/")
    revalidatePath("/admin")

    return {
      ok: true,
      message: "公告建立成功",
      data: { announcementId: result.insertedId.toString() },
    }
  } catch (error) {
    console.error("公告操作失敗:", error)
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: error instanceof Error ? error.message : "公告操作失敗",
    }
  }
}

// 編輯公告
export async function editAnnouncement(formData: FormData): Promise<ActionResult> {
  try {
    const rawData = {
      id: formData.get("id") as string,
      content: formData.get("content") as string,
      pinned: formData.get("pinned") === "true",
      expiresAt: formData.get("expiresAt") ? new Date(formData.get("expiresAt") as string) : undefined,
    }

    const validatedData = EditAnnouncementSchema.parse(rawData)
    const db = await getDatabase()

    const result = await db.collection(Collections.ANNOUNCEMENTS).updateOne(
      { _id: new ObjectId(validatedData.id) },
      {
        $set: {
          content: validatedData.content,
          pinned: validatedData.pinned,
          expiresAt: validatedData.expiresAt,
        },
      }
    )

    if (result.matchedCount === 0) {
      return {
        ok: false,
        code: "NOT_FOUND",
        message: "公告不存在",
      }
    }

    revalidatePath("/")
    revalidatePath("/admin")

    return {
      ok: true,
      message: "公告更新成功",
      data: { announcementId: validatedData.id },
    }
  } catch (error) {
    console.error("公告編輯失敗:", error)
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: error instanceof Error ? error.message : "公告編輯失敗",
    }
  }
}

// 刪除公告
export async function deleteAnnouncement(formData: FormData): Promise<ActionResult> {
  try {
    const announcementId = formData.get("id") as string

    if (!announcementId) {
      return {
        ok: false,
        code: "VALIDATION_ERROR",
        message: "公告 ID 不能為空",
      }
    }

    const db = await getDatabase()

    const result = await db.collection(Collections.ANNOUNCEMENTS).deleteOne({
      _id: new ObjectId(announcementId),
    })

    if (result.deletedCount === 0) {
      return {
        ok: false,
        code: "NOT_FOUND",
        message: "公告不存在",
      }
    }

    revalidatePath("/")
    revalidatePath("/admin")

    return {
      ok: true,
      message: "公告刪除成功",
    }
  } catch (error) {
    console.error("公告刪除失敗:", error)
    return {
      ok: false,
      code: "DATABASE_ERROR",
      message: "公告刪除失敗",
    }
  }
}

// 取得公告清單
export async function getAnnouncements(): Promise<ActionResult> {
  try {
    const db = await getDatabase()
    const now = new Date()

    const announcements = await db.collection(Collections.ANNOUNCEMENTS)
      .find({
        $or: [
          { expiresAt: { $exists: false } },
          { expiresAt: null },
          { expiresAt: { $gt: now } },
        ],
      })
      .sort({ pinned: -1, createdAt: -1 })
      .toArray()

    return {
      ok: true,
      message: "公告清單取得成功",
      data: { announcements },
    }
  } catch (error) {
    console.error("取得公告清單失敗:", error)
    return {
      ok: false,
      code: "DATABASE_ERROR",
      message: "取得公告清單失敗",
    }
  }
}

// 取得置頂公告
export async function getPinnedAnnouncements(): Promise<ActionResult> {
  try {
    const db = await getDatabase()
    const now = new Date()

    const announcements = await db.collection(Collections.ANNOUNCEMENTS)
      .find({
        pinned: true,
        $or: [
          { expiresAt: { $exists: false } },
          { expiresAt: null },
          { expiresAt: { $gt: now } },
        ],
      })
      .sort({ createdAt: -1 })
      .limit(3)
      .toArray()

    return {
      ok: true,
      message: "置頂公告取得成功",
      data: { announcements },
    }
  } catch (error) {
    console.error("取得置頂公告失敗:", error)
    return {
      ok: false,
      code: "DATABASE_ERROR",
      message: "取得置頂公告失敗",
    }
  }
}

