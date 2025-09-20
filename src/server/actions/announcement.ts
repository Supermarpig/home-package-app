"use server"

import { prisma } from "@/lib/prisma"
import { AnnouncementSchema, EditAnnouncementSchema } from "@/schemas/announcement"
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

    const announcement = await prisma.announcement.create({
      data: {
        content: validatedData.content,
        pinned: validatedData.pinned,
        createdBy: "system", // TODO: 從 session 取得使用者 ID
        expiresAt: validatedData.expiresAt,
      },
    })

    revalidatePath("/")
    revalidatePath("/admin")

    return {
      ok: true,
      message: "公告建立成功",
      data: { announcementId: announcement.id },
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

    const announcement = await prisma.announcement.update({
      where: { id: validatedData.id },
      data: {
        content: validatedData.content,
        pinned: validatedData.pinned,
        expiresAt: validatedData.expiresAt,
      },
    })

    revalidatePath("/")
    revalidatePath("/admin")

    return {
      ok: true,
      message: "公告更新成功",
      data: { announcementId: announcement.id },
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

    await prisma.announcement.delete({
      where: { id: announcementId },
    })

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
    const now = new Date()
    
    const announcements = await prisma.announcement.findMany({
      where: {
        OR: [
          { expiresAt: null },
          { expiresAt: { gt: now } },
        ],
      },
      orderBy: [
        { pinned: "desc" },
        { createdAt: "desc" },
      ],
    })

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
    const now = new Date()
    
    const announcements = await prisma.announcement.findMany({
      where: {
        pinned: true,
        OR: [
          { expiresAt: null },
          { expiresAt: { gt: now } },
        ],
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 3,
    })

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
