"use server"

import { prisma } from "@/lib/prisma"
import { UnitSchema, ResidentSchema, ResidentSearchSchema } from "@/schemas/unit"
import { revalidatePath } from "next/cache"
import type { Unit, Resident } from "@/generated/prisma"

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

    // 檢查戶別代碼是否已存在
    const existingUnit = await prisma.unit.findUnique({
      where: { unitCode: validatedData.unitCode },
    })

    let unit
    if (existingUnit) {
      // 更新現有戶別
      unit = await prisma.unit.update({
        where: { id: existingUnit.id },
        data: validatedData,
      })
    } else {
      // 建立新戶別
      unit = await prisma.unit.create({
        data: validatedData,
      })
    }

    revalidatePath("/admin")
    revalidatePath("/carrier")

    return {
      ok: true,
      message: existingUnit ? "戶別更新成功" : "戶別建立成功",
      data: { unitId: unit.id },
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

    // 檢查是否已存在相同住戶（同戶別、同姓氏、同手機後四碼）
    const existingResident = await prisma.resident.findFirst({
      where: {
        unitId: validatedData.unitId,
        surname: validatedData.surname,
        phoneLast4: validatedData.phoneLast4,
      },
    })

    let resident
    if (existingResident) {
      // 更新現有住戶
      resident = await prisma.resident.update({
        where: { id: existingResident.id },
        data: validatedData,
      })
    } else {
      // 建立新住戶
      resident = await prisma.resident.create({
        data: validatedData,
      })
    }

    revalidatePath("/admin")
    revalidatePath("/carrier")

    return {
      ok: true,
      message: existingResident ? "住戶更新成功" : "住戶建立成功",
      data: { residentId: resident.id },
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

    const whereClause: Record<string, unknown> = {
      isActive: true,
    }

    switch (validatedData.searchType) {
      case "surname":
        whereClause.surname = { contains: validatedData.query, mode: "insensitive" }
        break
      case "phone":
        whereClause.phoneLast4 = { contains: validatedData.query }
        break
      case "displayName":
        whereClause.displayName = { contains: validatedData.query, mode: "insensitive" }
        break
    }

    const residents = await prisma.resident.findMany({
      where: whereClause,
      include: {
        unit: true,
      },
      take: 20,
      orderBy: {
        surname: "asc",
      },
    })

    return {
      ok: true,
      message: "搜尋完成",
      data: { residents },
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
export async function getUnits(): Promise<ActionResult<Unit[]>> {
  try {
    const units = await prisma.unit.findMany({
      where: { isActive: true },
      include: {
        residents: {
          where: { isActive: true },
          select: {
            id: true,
            displayName: true,
            surname: true,
          },
        },
        _count: {
          select: {
            parcels: {
              where: {
                status: { in: ["ARRIVED", "NOTIFIED"] },
                arrivedAt: {
                  gte: new Date(new Date().setHours(0, 0, 0, 0)),
                },
              },
            },
          },
        },
      },
      orderBy: {
        unitCode: "asc",
      },
    })

    return {
      ok: true,
      message: "戶別清單取得成功",
      data: units,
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
export async function getResidentsByUnit(unitId: string): Promise<ActionResult<Resident[]>> {
  try {
    const residents = await prisma.resident.findMany({
      where: {
        unitId,
        isActive: true,
      },
      orderBy: {
        surname: "asc",
      },
    })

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
