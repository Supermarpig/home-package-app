"use server"

import { prisma } from "@/lib/prisma"
import { ParcelIntakeSchema, SignParcelSchema, BatchSignSchema, ReturnRequestSchema, MarkReturnedSchema } from "@/schemas/parcel"
import { revalidatePath } from "next/cache"

// 結果類型定義
type ActionResult<T = unknown> = {
  ok: boolean
  code?: string
  message: string
  data?: T
}

// 包裹登錄
export async function createParcelIntake(formData: FormData): Promise<ActionResult> {
  try {
    const rawData = {
      unitId: formData.get("unitId") as string,
      quantity: parseInt(formData.get("quantity") as string) || 1,
      carrier: formData.get("carrier") as string || undefined,
      trackingNumbers: formData.get("trackingNumbers") ? 
        (formData.get("trackingNumbers") as string).split(",").map(s => s.trim()).filter(Boolean) : 
        undefined,
      recipientHint: formData.get("recipientHint") as string || undefined,
      notes: formData.get("notes") as string || undefined,
      notifyNow: formData.get("notifyNow") === "true",
    }

    const validatedData = ParcelIntakeSchema.parse(rawData)

    // 建立包裹
    const parcel = await prisma.parcel.create({
      data: {
        unitId: validatedData.unitId,
        quantity: validatedData.quantity,
        carrier: validatedData.carrier,
        trackingNumbers: validatedData.trackingNumbers || [],
        recipientHint: validatedData.recipientHint,
        notes: validatedData.notes,
        status: "ARRIVED",
      },
    })

    // 建立事件記錄
    await prisma.parcelEvent.create({
      data: {
        parcelId: parcel.id,
        type: "ARRIVED",
        payload: {
          quantity: validatedData.quantity,
          carrier: validatedData.carrier,
          trackingNumbers: validatedData.trackingNumbers,
          recipientHint: validatedData.recipientHint,
        },
      },
    })

    // TODO: 排隊通知任務（非同步）
    if (validatedData.notifyNow) {
      // await enqueueArrivalNotifications({ parcelId: parcel.id })
    }

    revalidatePath("/today")
    revalidatePath("/carrier")

    return {
      ok: true,
      message: "包裹登錄成功",
      data: { parcelId: parcel.id },
    }
  } catch (error) {
    console.error("包裹登錄失敗:", error)
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: error instanceof Error ? error.message : "包裹登錄失敗",
    }
  }
}

// 包裹簽收
export async function signParcel(formData: FormData): Promise<ActionResult> {
  try {
    const rawData = {
      parcelId: formData.get("parcelId") as string,
      signer: formData.get("signer") as string,
      isProxy: formData.get("isProxy") === "true",
      notes: formData.get("notes") as string || undefined,
    }

    const validatedData = SignParcelSchema.parse(rawData)

    // 更新包裹狀態
    const parcel = await prisma.parcel.update({
      where: { id: validatedData.parcelId },
      data: {
        status: "SIGNED",
        updatedAt: new Date(),
      },
    })

    // 建立事件記錄
    await prisma.parcelEvent.create({
      data: {
        parcelId: parcel.id,
        type: "SIGNED",
        payload: {
          signer: validatedData.signer,
          isProxy: validatedData.isProxy,
          notes: validatedData.notes,
          signedAt: new Date().toISOString(),
        },
      },
    })

    // TODO: 排隊簽收通知任務
    // await enqueueSignNotification({ parcelId: parcel.id, signer: validatedData.signer })

    revalidatePath("/today")
    revalidatePath("/me")

    return {
      ok: true,
      message: "包裹簽收成功",
      data: { parcelId: parcel.id },
    }
  } catch (error) {
    console.error("包裹簽收失敗:", error)
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: error instanceof Error ? error.message : "包裹簽收失敗",
    }
  }
}

// 批次簽收
export async function batchSignParcels(formData: FormData): Promise<ActionResult> {
  try {
    const rawData = {
      parcelIds: JSON.parse(formData.get("parcelIds") as string),
      signer: formData.get("signer") as string,
      isProxy: formData.get("isProxy") === "true",
      notes: formData.get("notes") as string || undefined,
    }

    const validatedData = BatchSignSchema.parse(rawData)

    // 批次更新包裹狀態
    const updateResult = await prisma.parcel.updateMany({
      where: {
        id: { in: validatedData.parcelIds },
        status: { in: ["ARRIVED", "NOTIFIED"] },
      },
      data: {
        status: "SIGNED",
        updatedAt: new Date(),
      },
    })

    // 建立事件記錄
    const events = validatedData.parcelIds.map(parcelId => ({
      parcelId,
      type: "SIGNED" as const,
      payload: {
        signer: validatedData.signer,
        isProxy: validatedData.isProxy,
        notes: validatedData.notes,
        signedAt: new Date().toISOString(),
        batchSign: true,
      },
    }))

    await prisma.parcelEvent.createMany({
      data: events,
    })

    // TODO: 排隊批次簽收通知任務
    // await enqueueBatchSignNotification({ parcelIds: validatedData.parcelIds, signer: validatedData.signer })

    revalidatePath("/today")

    return {
      ok: true,
      message: `成功簽收 ${updateResult.count} 個包裹`,
      data: { signedCount: updateResult.count },
    }
  } catch (error) {
    console.error("批次簽收失敗:", error)
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: error instanceof Error ? error.message : "批次簽收失敗",
    }
  }
}

// 申請退貨
export async function createReturnRequest(formData: FormData): Promise<ActionResult> {
  try {
    const rawData = {
      parcelId: formData.get("parcelId") as string,
      reason: formData.get("reason") as string,
      customReason: formData.get("customReason") as string || undefined,
      carrier: formData.get("carrier") as string || undefined,
      notes: formData.get("notes") as string || undefined,
    }

    const validatedData = ReturnRequestSchema.parse(rawData)

    // 建立退貨記錄
    const returnRequest = await prisma.return.create({
      data: {
        parcelId: validatedData.parcelId,
        reason: validatedData.customReason || validatedData.reason,
        carrier: validatedData.carrier,
        createdBy: "system", // TODO: 從 session 取得使用者 ID
      },
    })

    // 更新包裹狀態
    await prisma.parcel.update({
      where: { id: validatedData.parcelId },
      data: { status: "RETURN_REQUESTED" },
    })

    // 建立事件記錄
    await prisma.parcelEvent.create({
      data: {
        parcelId: validatedData.parcelId,
        type: "RETURN_REQUESTED",
        payload: {
          returnId: returnRequest.id,
          reason: returnRequest.reason,
          carrier: returnRequest.carrier,
        },
      },
    })

    // TODO: 排隊退貨通知任務
    // await enqueueReturnNotification({ parcelId: validatedData.parcelId, returnId: returnRequest.id })

    revalidatePath("/returns")
    revalidatePath("/today")

    return {
      ok: true,
      message: "退貨申請成功",
      data: { returnId: returnRequest.id },
    }
  } catch (error) {
    console.error("退貨申請失敗:", error)
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: error instanceof Error ? error.message : "退貨申請失敗",
    }
  }
}

// 標記退貨完成
export async function markReturned(formData: FormData): Promise<ActionResult> {
  try {
    const rawData = {
      returnId: formData.get("returnId") as string,
      returnTracking: formData.get("returnTracking") as string || undefined,
      notes: formData.get("notes") as string || undefined,
    }

    const validatedData = MarkReturnedSchema.parse(rawData)

    // 更新退貨記錄
    const returnRequest = await prisma.return.update({
      where: { id: validatedData.returnId },
      data: {
        returnTracking: validatedData.returnTracking,
        closedAt: new Date(),
      },
    })

    // 更新包裹狀態
    await prisma.parcel.update({
      where: { id: returnRequest.parcelId },
      data: { status: "RETURNED" },
    })

    // 建立事件記錄
    await prisma.parcelEvent.create({
      data: {
        parcelId: returnRequest.parcelId,
        type: "RETURNED",
        payload: {
          returnId: returnRequest.id,
          returnTracking: validatedData.returnTracking,
          notes: validatedData.notes,
          returnedAt: new Date().toISOString(),
        },
      },
    })

    revalidatePath("/returns")
    revalidatePath("/today")

    return {
      ok: true,
      message: "退貨完成",
      data: { returnId: returnRequest.id },
    }
  } catch (error) {
    console.error("標記退貨完成失敗:", error)
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: error instanceof Error ? error.message : "標記退貨完成失敗",
    }
  }
}
