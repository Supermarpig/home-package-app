import { create } from 'zustand'

// UI 篩選狀態
interface UIFilters {
  dateRange: {
    from: Date | null
    to: Date | null
  }
  unitId: string | null
  status: string | null
  carrier: string | null
  search: string
}

// 選擇狀態
interface Selection {
  selectedParcelIds: string[]
  isAllSelected: boolean
}

// 覆蓋層狀態
interface Overlays {
  isDialogOpen: boolean
  isSheetOpen: boolean
  isToastVisible: boolean
  toastMessage: string
  toastType: 'success' | 'error' | 'warning' | 'info'
}

// UI 狀態介面
interface UIState {
  // 篩選狀態
  filters: UIFilters
  setFilters: (filters: Partial<UIFilters>) => void
  resetFilters: () => void
  
  // 選擇狀態
  selection: Selection
  toggleParcelSelection: (parcelId: string) => void
  selectAllParcels: (parcelIds: string[]) => void
  clearSelection: () => void
  setSelectedParcel: (parcelIds: string[]) => void
  
  // 覆蓋層狀態
  overlays: Overlays
  openDialog: () => void
  closeDialog: () => void
  openSheet: () => void
  closeSheet: () => void
  showToast: (message: string, type?: Overlays['toastType']) => void
  hideToast: () => void
  
  // 分頁狀態
  currentPage: number
  pageSize: number
  setCurrentPage: (page: number) => void
  setPageSize: (size: number) => void
}

// 預設篩選狀態
const defaultFilters: UIFilters = {
  dateRange: {
    from: null,
    to: null
  },
  unitId: null,
  status: null,
  carrier: null,
  search: ''
}

// 預設選擇狀態
const defaultSelection: Selection = {
  selectedParcelIds: [],
  isAllSelected: false
}

// 預設覆蓋層狀態
const defaultOverlays: Overlays = {
  isDialogOpen: false,
  isSheetOpen: false,
  isToastVisible: false,
  toastMessage: '',
  toastType: 'info'
}

export const useUIStore = create<UIState>((set) => ({
  // 篩選狀態
  filters: defaultFilters,
  setFilters: (newFilters) => set((state) => ({
    filters: { ...state.filters, ...newFilters }
  })),
  resetFilters: () => set({ filters: defaultFilters }),
  
  // 選擇狀態
  selection: defaultSelection,
  toggleParcelSelection: (parcelId) => set((state) => {
    const { selectedParcelIds } = state.selection
    const isSelected = selectedParcelIds.includes(parcelId)
    
    if (isSelected) {
      return {
        selection: {
          selectedParcelIds: selectedParcelIds.filter(id => id !== parcelId),
          isAllSelected: false
        }
      }
    } else {
      return {
        selection: {
          selectedParcelIds: [...selectedParcelIds, parcelId],
          isAllSelected: false
        }
      }
    }
  }),
  selectAllParcels: (parcelIds) => set((state) => ({
    selection: {
      selectedParcelIds: parcelIds,
      isAllSelected: true
    }
  })),
  clearSelection: () => set({ selection: defaultSelection }),
  setSelectedParcel: (parcelIds) => set(() => ({
    selection: {
      selectedParcelIds: parcelIds,
      isAllSelected: false
    }
  })),
  
  // 覆蓋層狀態
  overlays: defaultOverlays,
  openDialog: () => set((state) => ({
    overlays: { ...state.overlays, isDialogOpen: true }
  })),
  closeDialog: () => set((state) => ({
    overlays: { ...state.overlays, isDialogOpen: false }
  })),
  openSheet: () => set((state) => ({
    overlays: { ...state.overlays, isSheetOpen: true }
  })),
  closeSheet: () => set((state) => ({
    overlays: { ...state.overlays, isSheetOpen: false }
  })),
  showToast: (message, type = 'info') => set((state) => ({
    overlays: {
      ...state.overlays,
      isToastVisible: true,
      toastMessage: message,
      toastType: type
    }
  })),
  hideToast: () => set((state) => ({
    overlays: { ...state.overlays, isToastVisible: false }
  })),
  
  // 分頁狀態
  currentPage: 1,
  pageSize: 20,
  setCurrentPage: (page) => set({ currentPage: page }),
  setPageSize: (size) => set({ pageSize: size, currentPage: 1 })
}))
