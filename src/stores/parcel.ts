import { create } from 'zustand'
import type { Parcel, Unit, Resident } from '@/generated/prisma'

// 包裹狀態介面
interface ParcelState {
  // 包裹資料
  parcels: Parcel[]
  selectedParcel: Parcel | null
  isLoading: boolean
  error: string | null
  
  // 戶別與住戶資料
  units: Unit[]
  residents: Resident[]
  selectedUnit: Unit | null
  selectedResident: Resident | null
  
  // 操作狀態
  isSigning: boolean
  isCreating: boolean
  isUpdating: boolean
  
  // Actions
  setParcels: (parcels: Parcel[]) => void
  setSelectedParcel: (parcel: Parcel | null) => void
  setLoading: (loading: boolean) => void
  setError: (error: string | null) => void
  
  setUnits: (units: Unit[]) => void
  setResidents: (residents: Resident[]) => void
  setSelectedUnit: (unit: Unit | null) => void
  setSelectedResident: (resident: Resident | null) => void
  
  setSigning: (signing: boolean) => void
  setCreating: (creating: boolean) => void
  setUpdating: (updating: boolean) => void
  
  // 包裹操作
  addParcel: (parcel: Parcel) => void
  updateParcel: (id: string, updates: Partial<Parcel>) => void
  removeParcel: (id: string) => void
  
  // 重置狀態
  reset: () => void
}

// 預設狀態
const defaultState = {
  parcels: [],
  selectedParcel: null,
  isLoading: false,
  error: null,
  units: [],
  residents: [],
  selectedUnit: null,
  selectedResident: null,
  isSigning: false,
  isCreating: false,
  isUpdating: false
}

export const useParcelStore = create<ParcelState>((set) => ({
  ...defaultState,
  
  // 包裹資料操作
  setParcels: (parcels) => set({ parcels }),
  setSelectedParcel: (parcel) => set({ selectedParcel: parcel }),
  setLoading: (loading) => set({ isLoading: loading }),
  setError: (error) => set({ error }),
  
  // 戶別與住戶資料操作
  setUnits: (units) => set({ units }),
  setResidents: (residents) => set({ residents }),
  setSelectedUnit: (unit) => set({ selectedUnit: unit }),
  setSelectedResident: (resident) => set({ selectedResident: resident }),
  
  // 操作狀態
  setSigning: (signing) => set({ isSigning: signing }),
  setCreating: (creating) => set({ isCreating: creating }),
  setUpdating: (updating) => set({ isUpdating: updating }),
  
  // 包裹操作
  addParcel: (parcel) => set((state) => ({
    parcels: [parcel, ...state.parcels]
  })),
  updateParcel: (id, updates) => set((state) => ({
    parcels: state.parcels.map(parcel => 
      parcel.id === id ? { ...parcel, ...updates } : parcel
    ),
    selectedParcel: state.selectedParcel?.id === id 
      ? { ...state.selectedParcel, ...updates }
      : state.selectedParcel
  })),
  removeParcel: (id) => set((state) => ({
    parcels: state.parcels.filter(parcel => parcel.id !== id),
    selectedParcel: state.selectedParcel?.id === id ? null : state.selectedParcel
  })),
  
  // 重置狀態
  reset: () => set(defaultState)
}))
