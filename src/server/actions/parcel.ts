"use server"

import { getDatabase, Collections } from "@/lib/mongodb"
import { ObjectId } from "mongodb"
import { ParcelIntakeSchema, SignParcelSchema, BatchSignSchema, ReturnRequestSchema, MarkReturnedSchema } from "@/schemas/parcel"
import type { Parcel, ParcelEvent, Return } from "@/types/models"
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
    const db = await getDatabase()

    // 檢查 Unit 是否存在
    const unitExists = await db.collection(Collections.UNITS).findOne({ 
      _id: new ObjectId(validatedData.unitId) 
    })
    if (!unitExists) {
      return {
        ok: false,
        code: "NOT_FOUND",
        message: "戶別不存在",
      }
    }

    const now = new Date()
    
    // 建立包裹
    const parcel: Parcel = {
      unitId: new ObjectId(validatedData.unitId),
      quantity: validatedData.quantity,
      carrier: validatedData.carrier,
      trackingNumbers: validatedData.trackingNumbers || [],
      recipientHint: validatedData.recipientHint,
      notes: validatedData.notes,
      status: "ARRIVED",
      arrivedAt: now,
      createdAt: now,
      updatedAt: now,
    }

    const parcelResult = await db.collection(Collections.PARCELS).insertOne(parcel)

    // 建立事件記錄
    const event: ParcelEvent = {
      parcelId: parcelResult.insertedId,
      type: "ARRIVED",
      payload: {
        quantity: validatedData.quantity,
        carrier: validatedData.carrier,
        trackingNumbers: validatedData.trackingNumbers,
        recipientHint: validatedData.recipientHint,
      },
      createdAt: now,
    }

    await db.collection(Collections.PARCEL_EVENTS).insertOne(event)

    // TODO: 排隊通知任務（非同步）
    if (validatedData.notifyNow) {
      // await enqueueArrivalNotifications({ parcelId: parcelResult.insertedId })
    }

    revalidatePath("/today")
    revalidatePath("/carrier")

    return {
      ok: true,
      message: "包裹登錄成功",
      data: { parcelId: parcelResult.insertedId.toString() },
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
    const db = await getDatabase()

    const parcelId = new ObjectId(validatedData.parcelId)
    const now = new Date()

    // 更新包裹狀態
    const updateResult = await db.collection(Collections.PARCELS).updateOne(
      { _id: parcelId },
      { 
        $set: { 
          status: "SIGNED",
          updatedAt: now,
        } 
      }
    )

    if (updateResult.matchedCount === 0) {
      return {
        ok: false,
        code: "NOT_FOUND",
        message: "包裹不存在",
      }
    }

    // 建立事件記錄
    const event: ParcelEvent = {
      parcelId,
      type: "SIGNED",
      payload: {
        signer: validatedData.signer,
        isProxy: validatedData.isProxy,
        notes: validatedData.notes,
        signedAt: now.toISOString(),
      },
      createdAt: now,
    }

    await db.collection(Collections.PARCEL_EVENTS).insertOne(event)

    // TODO: 排隊簽收通知任務
    // await enqueueSignNotification({ parcelId, signer: validatedData.signer })

    revalidatePath("/today")
    revalidatePath("/me")

    return {
      ok: true,
      message: "包裹簽收成功",
      data: { parcelId: parcelId.toString() },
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
    const db = await getDatabase()

    const parcelObjectIds = validatedData.parcelIds.map(id => new ObjectId(id))
    const now = new Date()

    // 批次更新包裹狀態
    const updateResult = await db.collection(Collections.PARCELS).updateMany(
      {
        _id: { $in: parcelObjectIds },
        status: { $in: ["ARRIVED", "NOTIFIED"] },
      },
      {
        $set: {
          status: "SIGNED",
          updatedAt: now,
        },
      }
    )

    // 建立事件記錄
    const events: ParcelEvent[] = parcelObjectIds.map(parcelId => ({
      parcelId,
      type: "SIGNED" as const,
      payload: {
        signer: validatedData.signer,
        isProxy: validatedData.isProxy,
        notes: validatedData.notes,
        signedAt: now.toISOString(),
        batchSign: true,
      },
      createdAt: now,
    }))

    if (events.length > 0) {
      await db.collection(Collections.PARCEL_EVENTS).insertMany(events)
    }

    // TODO: 排隊批次簽收通知任務
    // await enqueueBatchSignNotification({ parcelIds: parcelObjectIds, signer: validatedData.signer })

    revalidatePath("/today")

    return {
      ok: true,
      message: `成功簽收 ${updateResult.modifiedCount} 個包裹`,
      data: { signedCount: updateResult.modifiedCount },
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
    const db = await getDatabase()

    const parcelId = new ObjectId(validatedData.parcelId)
    const now = new Date()

    // 建立退貨記錄
    const returnRequest: Return = {
      parcelId,
      reason: validatedData.customReason || validatedData.reason,
      carrier: validatedData.carrier,
      createdBy: "system", // TODO: 從 session 取得使用者 ID
      createdAt: now,
    }

    const returnResult = await db.collection(Collections.RETURNS).insertOne(returnRequest)

    // 更新包裹狀態
    await db.collection(Collections.PARCELS).updateOne(
      { _id: parcelId },
      { 
        $set: { 
          status: "RETURN_REQUESTED",
          updatedAt: now,
        } 
      }
    )

    // 建立事件記錄
    const event: ParcelEvent = {
      parcelId,
      type: "RETURN_REQUESTED",
      payload: {
        returnId: returnResult.insertedId.toString(),
        reason: returnRequest.reason,
        carrier: returnRequest.carrier,
      },
      createdAt: now,
    }

    await db.collection(Collections.PARCEL_EVENTS).insertOne(event)

    // TODO: 排隊退貨通知任務
    // await enqueueReturnNotification({ parcelId, returnId: returnResult.insertedId })

    revalidatePath("/returns")
    revalidatePath("/today")

    return {
      ok: true,
      message: "退貨申請成功",
      data: { returnId: returnResult.insertedId.toString() },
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
    const db = await getDatabase()

    const returnId = new ObjectId(validatedData.returnId)
    const now = new Date()

    // 更新退貨記錄
    const updateResult = await db.collection(Collections.RETURNS).findOneAndUpdate(
      { _id: returnId },
      {
        $set: {
          returnTracking: validatedData.returnTracking,
          closedAt: now,
        },
      },
      { returnDocument: "after" }
    )

    if (!updateResult) {
      return {
        ok: false,
        code: "NOT_FOUND",
        message: "退貨記錄不存在",
      }
    }

    // 更新包裹狀態
    await db.collection(Collections.PARCELS).updateOne(
      { _id: updateResult.parcelId },
      { 
        $set: { 
          status: "RETURNED",
          updatedAt: now,
        } 
      }
    )

    // 建立事件記錄
    const event: ParcelEvent = {
      parcelId: updateResult.parcelId,
      type: "RETURNED",
      payload: {
        returnId: returnId.toString(),
        returnTracking: validatedData.returnTracking,
        notes: validatedData.notes,
        returnedAt: now.toISOString(),
      },
      createdAt: now,
    }

    await db.collection(Collections.PARCEL_EVENTS).insertOne(event)

    revalidatePath("/returns")
    revalidatePath("/today")

    return {
      ok: true,
      message: "退貨完成",
      data: { returnId: returnId.toString() },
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


