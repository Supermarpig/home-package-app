"use server"

import { getDatabase, Collections } from "@/lib/mongodb"
import { ObjectId } from "mongodb"
import { EmailBindingSchema, LineBindingSchema, NotificationPreferenceSchema } from "@/schemas/notification"
import type { NotificationEndpoint, ResidentPreference } from "@/types/models"
import { revalidatePath } from "next/cache"

// 結果類型定義
type ActionResult<T = unknown> = {
  ok: boolean
  code?: string
  message: string
  data?: T
}

// 綁定 Email
export async function bindEmail(formData: FormData): Promise<ActionResult> {
  try {
    const rawData = {
      email: formData.get("email") as string,
      enabled: formData.get("enabled") === "true",
    }

    const validatedData = EmailBindingSchema.parse(rawData)
    const residentId = formData.get("residentId") as string

    if (!residentId) {
      return {
        ok: false,
        code: "VALIDATION_ERROR",
        message: "住戶 ID 不能為空",
      }
    }

    const db = await getDatabase()
    const residentObjectId = new ObjectId(residentId)
    const now = new Date()

    // 檢查是否已存在相同的 Email 綁定
    const existingEndpoint = await db.collection(Collections.NOTIFICATION_ENDPOINTS).findOne({
      residentId: residentObjectId,
      channel: "EMAIL",
      address: validatedData.email,
    })

    if (existingEndpoint) {
      // 更新現有綁定
      await db.collection(Collections.NOTIFICATION_ENDPOINTS).updateOne(
        { _id: existingEndpoint._id },
        {
          $set: {
            active: validatedData.enabled,
            updatedAt: now,
          },
        }
      )
    } else {
      // 建立新綁定
      const endpoint: NotificationEndpoint = {
        residentId: residentObjectId,
        channel: "EMAIL",
        address: validatedData.email,
        active: validatedData.enabled,
        createdAt: now,
        updatedAt: now,
      }

      await db.collection(Collections.NOTIFICATION_ENDPOINTS).insertOne(endpoint)
    }

    // 更新住戶的 email 欄位
    await db.collection(Collections.RESIDENTS).updateOne(
      { _id: residentObjectId },
      { $set: { email: validatedData.email, updatedAt: now } }
    )

    revalidatePath("/user/me")
    revalidatePath("/admin")

    return {
      ok: true,
      message: "Email 綁定成功",
    }
  } catch (error) {
    console.error("Email 綁定失敗:", error)
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: error instanceof Error ? error.message : "Email 綁定失敗",
    }
  }
}

// 綁定 LINE
export async function bindLine(formData: FormData): Promise<ActionResult> {
  try {
    const rawData = {
      lineUserId: formData.get("lineUserId") as string,
      enabled: formData.get("enabled") === "true",
    }

    const validatedData = LineBindingSchema.parse(rawData)
    const residentId = formData.get("residentId") as string

    if (!residentId) {
      return {
        ok: false,
        code: "VALIDATION_ERROR",
        message: "住戶 ID 不能為空",
      }
    }

    const db = await getDatabase()
    const residentObjectId = new ObjectId(residentId)
    const now = new Date()

    // 檢查是否已存在相同的 LINE 綁定
    const existingEndpoint = await db.collection(Collections.NOTIFICATION_ENDPOINTS).findOne({
      residentId: residentObjectId,
      channel: "LINE_MESSAGING",
      address: validatedData.lineUserId,
    })

    if (existingEndpoint) {
      // 更新現有綁定
      await db.collection(Collections.NOTIFICATION_ENDPOINTS).updateOne(
        { _id: existingEndpoint._id },
        {
          $set: {
            active: validatedData.enabled,
            updatedAt: now,
          },
        }
      )
    } else {
      // 建立新綁定
      const endpoint: NotificationEndpoint = {
        residentId: residentObjectId,
        channel: "LINE_MESSAGING",
        address: validatedData.lineUserId,
        active: validatedData.enabled,
        createdAt: now,
        updatedAt: now,
      }

      await db.collection(Collections.NOTIFICATION_ENDPOINTS).insertOne(endpoint)
    }

    // 更新住戶的 lineUserId 欄位
    await db.collection(Collections.RESIDENTS).updateOne(
      { _id: residentObjectId },
      { $set: { lineUserId: validatedData.lineUserId, updatedAt: now } }
    )

    revalidatePath("/user/me")
    revalidatePath("/admin")

    return {
      ok: true,
      message: "LINE 綁定成功",
    }
  } catch (error) {
    console.error("LINE 綁定失敗:", error)
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: error instanceof Error ? error.message : "LINE 綁定失敗",
    }
  }
}

// 解除通知綁定
export async function unbindNotification(formData: FormData): Promise<ActionResult> {
  try {
    const endpointId = formData.get("endpointId") as string

    if (!endpointId) {
      return {
        ok: false,
        code: "VALIDATION_ERROR",
        message: "通知端點 ID 不能為空",
      }
    }

    const db = await getDatabase()

    const result = await db.collection(Collections.NOTIFICATION_ENDPOINTS).deleteOne({
      _id: new ObjectId(endpointId),
    })

    if (result.deletedCount === 0) {
      return {
        ok: false,
        code: "NOT_FOUND",
        message: "通知端點不存在",
      }
    }

    revalidatePath("/user/me")
    revalidatePath("/admin")

    return {
      ok: true,
      message: "通知綁定已解除",
    }
  } catch (error) {
    console.error("解除通知綁定失敗:", error)
    return {
      ok: false,
      code: "DATABASE_ERROR",
      message: "解除通知綁定失敗",
    }
  }
}

// 更新通知偏好設定
export async function updateNotificationSettings(formData: FormData): Promise<ActionResult> {
  try {
    const rawData = {
      arrivalNotification: formData.get("arrivalNotification") === "true",
      signNotification: formData.get("signNotification") === "true",
      returnNotification: formData.get("returnNotification") === "true",
      quietHours: {
        enabled: formData.get("quietHoursEnabled") === "true",
        start: formData.get("quietHoursStart") as string,
        end: formData.get("quietHoursEnd") as string,
      },
    }

    const validatedData = NotificationPreferenceSchema.parse(rawData)
    const residentId = formData.get("residentId") as string

    if (!residentId) {
      return {
        ok: false,
        code: "VALIDATION_ERROR",
        message: "住戶 ID 不能為空",
      }
    }

    const db = await getDatabase()
    const residentObjectId = new ObjectId(residentId)
    const now = new Date()

    // 更新或建立通知偏好設定
    const preferences = [
      { channel: "arrival", enabled: validatedData.arrivalNotification },
      { channel: "sign", enabled: validatedData.signNotification },
      { channel: "return", enabled: validatedData.returnNotification },
    ]

    for (const pref of preferences) {
      await db.collection(Collections.RESIDENT_PREFERENCES).updateOne(
        {
          residentId: residentObjectId,
          channel: pref.channel as "EMAIL" | "LINE_MESSAGING" | "LINE_NOTIFY",
        },
        {
          $set: {
            enabled: pref.enabled,
            updatedAt: now,
          },
          $setOnInsert: {
            residentId: residentObjectId,
            channel: pref.channel as "EMAIL" | "LINE_MESSAGING" | "LINE_NOTIFY",
            createdAt: now,
          },
        },
        { upsert: true }
      )
    }

    revalidatePath("/user/me")

    return {
      ok: true,
      message: "通知設定更新成功",
    }
  } catch (error) {
    console.error("更新通知設定失敗:", error)
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: error instanceof Error ? error.message : "更新通知設定失敗",
    }
  }
}

// 取得住戶的通知設定
export async function getNotificationSettings(residentId: string): Promise<ActionResult> {
  try {
    const db = await getDatabase()
    const residentObjectId = new ObjectId(residentId)

    const [preferences, endpoints] = await Promise.all([
      db.collection(Collections.RESIDENT_PREFERENCES)
        .find({ residentId: residentObjectId })
        .toArray(),
      db.collection(Collections.NOTIFICATION_ENDPOINTS)
        .find({ residentId: residentObjectId, active: true })
        .toArray(),
    ])

    return {
      ok: true,
      message: "通知設定取得成功",
      data: { preferences, endpoints },
    }
  } catch (error) {
    console.error("取得通知設定失敗:", error)
    return {
      ok: false,
      code: "DATABASE_ERROR",
      message: "取得通知設定失敗",
    }
  }
}

