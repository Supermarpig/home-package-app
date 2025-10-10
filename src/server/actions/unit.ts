"use server"

import { getDatabase, Collections } from "@/lib/mongodb"
import { ObjectId } from "mongodb"
import { UnitSchema, ResidentSchema, ResidentSearchSchema } from "@/schemas/unit"
import type { Unit, Resident } from "@/types/models"
import { revalidatePath } from "next/cache"

// 結果類型定義
type ActionResult<T = unknown> = {
  ok: boolean
  code?: string
  message: string
  data?: T
}

// 建立或更新戶別
export async function upsertUnit(formData: FormData): Promise<ActionResult> {
  try {
    const rawData = {
      unitCode: formData.get("unitCode") as string,
      address: formData.get("address") as string,
      building: formData.get("building") as string || undefined,
      floor: formData.get("floor") as string || undefined,
      room: formData.get("room") as string || undefined,
      isActive: formData.get("isActive") === "true",
    }

    const validatedData = UnitSchema.parse(rawData)
    const db = await getDatabase()

    // 檢查戶別代碼是否已存在
    const existingUnit = await db.collection(Collections.UNITS).findOne({
      unitCode: validatedData.unitCode,
    })

    const now = new Date()

    if (existingUnit) {
      // 更新現有戶別
      await db.collection(Collections.UNITS).updateOne(
        { _id: existingUnit._id },
        {
          $set: {
            ...validatedData,
            updatedAt: now,
          },
        }
      )

      revalidatePath("/admin")
      revalidatePath("/carrier")

      return {
        ok: true,
        message: "戶別更新成功",
        data: { unitId: existingUnit._id.toString() },
      }
    } else {
      // 建立新戶別
      const unit: Unit = {
        ...validatedData,
        createdAt: now,
        updatedAt: now,
      }

      const result = await db.collection(Collections.UNITS).insertOne(unit)

      revalidatePath("/admin")
      revalidatePath("/carrier")

      return {
        ok: true,
        message: "戶別建立成功",
        data: { unitId: result.insertedId.toString() },
      }
    }
  } catch (error) {
    console.error("戶別操作失敗:", error)
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: error instanceof Error ? error.message : "戶別操作失敗",
    }
  }
}

// 建立或更新住戶
export async function upsertResident(formData: FormData): Promise<ActionResult> {
  try {
    const rawData = {
      unitId: formData.get("unitId") as string,
      displayName: formData.get("displayName") as string,
      surname: formData.get("surname") as string,
      phoneLast4: formData.get("phoneLast4") as string,
      email: formData.get("email") as string || undefined,
      lineUserId: formData.get("lineUserId") as string || undefined,
      isActive: formData.get("isActive") === "true",
    }

    const validatedData = ResidentSchema.parse(rawData)
    const db = await getDatabase()

    // 檢查 Unit 是否存在
    const unitExists = await db.collection(Collections.UNITS).findOne({
      _id: new ObjectId(validatedData.unitId),
    })

    if (!unitExists) {
      return {
        ok: false,
        code: "NOT_FOUND",
        message: "戶別不存在",
      }
    }

    // 檢查是否已存在相同住戶（同戶別、同姓氏、同手機後四碼）
    const existingResident = await db.collection(Collections.RESIDENTS).findOne({
      unitId: new ObjectId(validatedData.unitId),
      surname: validatedData.surname,
      phoneLast4: validatedData.phoneLast4,
    })

    const now = new Date()

    if (existingResident) {
      // 更新現有住戶
      await db.collection(Collections.RESIDENTS).updateOne(
        { _id: existingResident._id },
        {
          $set: {
            unitId: new ObjectId(validatedData.unitId),
            displayName: validatedData.displayName,
            surname: validatedData.surname,
            phoneLast4: validatedData.phoneLast4,
            email: validatedData.email,
            lineUserId: validatedData.lineUserId,
            isActive: validatedData.isActive,
            updatedAt: now,
          },
        }
      )

      revalidatePath("/admin")
      revalidatePath("/carrier")

      return {
        ok: true,
        message: "住戶更新成功",
        data: { residentId: existingResident._id.toString() },
      }
    } else {
      // 建立新住戶
      const resident: Resident = {
        unitId: new ObjectId(validatedData.unitId),
        displayName: validatedData.displayName,
        surname: validatedData.surname,
        phoneLast4: validatedData.phoneLast4,
        email: validatedData.email,
        lineUserId: validatedData.lineUserId,
        isActive: validatedData.isActive,
        createdAt: now,
        updatedAt: now,
      }

      const result = await db.collection(Collections.RESIDENTS).insertOne(resident)

      revalidatePath("/admin")
      revalidatePath("/carrier")

      return {
        ok: true,
        message: "住戶建立成功",
        data: { residentId: result.insertedId.toString() },
      }
    }
  } catch (error) {
    console.error("住戶操作失敗:", error)
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: error instanceof Error ? error.message : "住戶操作失敗",
    }
  }
}

// 搜尋住戶
export async function searchResidents(formData: FormData): Promise<ActionResult> {
  try {
    const rawData = {
      query: formData.get("query") as string,
      searchType: formData.get("searchType") as string || "surname",
    }

    const validatedData = ResidentSearchSchema.parse(rawData)
    const db = await getDatabase()

    const filter: Record<string, unknown> = {
      isActive: true,
    }

    switch (validatedData.searchType) {
      case "surname":
        filter.surname = { $regex: validatedData.query, $options: "i" }
        break
      case "phone":
        filter.phoneLast4 = { $regex: validatedData.query }
        break
      case "displayName":
        filter.displayName = { $regex: validatedData.query, $options: "i" }
        break
    }

    // 查詢住戶
    const residents = await db.collection(Collections.RESIDENTS)
      .find(filter)
      .limit(20)
      .sort({ surname: 1 })
      .toArray()

    // 取得關聯的戶別資訊
    const unitIds = residents.map(r => r.unitId)
    const units = await db.collection(Collections.UNITS)
      .find({ _id: { $in: unitIds } })
      .toArray()

    const unitMap = new Map(units.map(u => [u._id.toString(), u]))

    // 組合結果
    const residentsWithUnit = residents.map(r => ({
      ...r,
      unit: unitMap.get(r.unitId.toString()),
    }))

    return {
      ok: true,
      message: "搜尋完成",
      data: { residents: residentsWithUnit },
    }
  } catch (error) {
    console.error("住戶搜尋失敗:", error)
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: error instanceof Error ? error.message : "住戶搜尋失敗",
    }
  }
}

// 取得戶別清單
export async function getUnits(): Promise<ActionResult> {
  try {
    const db = await getDatabase()

    // 取得所有活躍戶別
    const units = await db.collection(Collections.UNITS)
      .find({ isActive: true })
      .sort({ unitCode: 1 })
      .toArray()

    // 取得每個戶別的住戶數量和今日包裹數量
    const unitsWithCounts = await Promise.all(
      units.map(async (unit) => {
        // 活躍住戶數
        const residentCount = await db.collection(Collections.RESIDENTS).countDocuments({
          unitId: unit._id,
          isActive: true,
        })

        // 今日未簽收包裹數
        const todayStart = new Date()
        todayStart.setHours(0, 0, 0, 0)

        const parcelCount = await db.collection(Collections.PARCELS).countDocuments({
          unitId: unit._id,
          status: { $in: ["ARRIVED", "NOTIFIED"] },
          arrivedAt: { $gte: todayStart },
        })

        return {
          ...unit,
          _count: {
            residents: residentCount,
            parcels: parcelCount,
          },
        }
      })
    )

    return {
      ok: true,
      message: "戶別清單取得成功",
      data: unitsWithCounts,
    }
  } catch (error) {
    console.error("取得戶別清單失敗:", error)
    return {
      ok: false,
      code: "DATABASE_ERROR",
      message: "取得戶別清單失敗",
    }
  }
}

// 取得住戶清單（依戶別）
export async function getResidentsByUnit(unitId: string): Promise<ActionResult> {
  try {
    const db = await getDatabase()

    const residents = await db.collection(Collections.RESIDENTS)
      .find({
        unitId: new ObjectId(unitId),
        isActive: true,
      })
      .sort({ surname: 1 })
      .toArray()

    return {
      ok: true,
      message: "住戶清單取得成功",
      data: residents,
    }
  } catch (error) {
    console.error("取得住戶清單失敗:", error)
    return {
      ok: false,
      code: "DATABASE_ERROR",
      message: "取得住戶清單失敗",
    }
  }
}


