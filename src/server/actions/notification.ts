"use server"

import { prisma } from "@/lib/prisma"
import { EmailBindingSchema, LineBindingSchema, NotificationPreferenceSchema } from "@/schemas/notification"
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

    // 檢查是否已存在相同的 Email 綁定
    const existingEndpoint = await prisma.notificationEndpoint.findFirst({
      where: {
        residentId,
        channel: "EMAIL",
        address: validatedData.email,
      },
    })

    if (existingEndpoint) {
      // 更新現有綁定
      await prisma.notificationEndpoint.update({
        where: { id: existingEndpoint.id },
        data: {
          active: validatedData.enabled,
          updatedAt: new Date(),
        },
      })
    } else {
      // 建立新綁定
      await prisma.notificationEndpoint.create({
        data: {
          residentId,
          channel: "EMAIL",
          address: validatedData.email,
          active: validatedData.enabled,
        },
      })
    }

    // 更新住戶的 email 欄位
    await prisma.resident.update({
      where: { id: residentId },
      data: { email: validatedData.email },
    })

    revalidatePath("/me")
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

    // 檢查是否已存在相同的 LINE 綁定
    const existingEndpoint = await prisma.notificationEndpoint.findFirst({
      where: {
        residentId,
        channel: "LINE_MESSAGING",
        address: validatedData.lineUserId,
      },
    })

    if (existingEndpoint) {
      // 更新現有綁定
      await prisma.notificationEndpoint.update({
        where: { id: existingEndpoint.id },
        data: {
          active: validatedData.enabled,
          updatedAt: new Date(),
        },
      })
    } else {
      // 建立新綁定
      await prisma.notificationEndpoint.create({
        data: {
          residentId,
          channel: "LINE_MESSAGING",
          address: validatedData.lineUserId,
          active: validatedData.enabled,
        },
      })
    }

    // 更新住戶的 lineUserId 欄位
    await prisma.resident.update({
      where: { id: residentId },
      data: { lineUserId: validatedData.lineUserId },
    })

    revalidatePath("/me")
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

    await prisma.notificationEndpoint.delete({
      where: { id: endpointId },
    })

    revalidatePath("/me")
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

    // 更新或建立通知偏好設定
    const preferences = [
      { channel: "arrival", enabled: validatedData.arrivalNotification },
      { channel: "sign", enabled: validatedData.signNotification },
      { channel: "return", enabled: validatedData.returnNotification },
    ]

    for (const pref of preferences) {
      await prisma.residentPreference.upsert({
        where: {
          id: `${residentId}_${pref.channel}`,
        },
        update: {
          enabled: pref.enabled,
          updatedAt: new Date(),
        },
        create: {
          residentId,
          channel: pref.channel,
          enabled: pref.enabled,
        },
      })
    }

    revalidatePath("/me")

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
    const preferences = await prisma.residentPreference.findMany({
      where: { residentId },
    })

    const endpoints = await prisma.notificationEndpoint.findMany({
      where: { residentId, active: true },
    })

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
