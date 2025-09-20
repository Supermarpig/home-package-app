'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { useParcelStore } from '@/stores/parcel'
import { useUIStore } from '@/stores/ui'
import { batchSignParcels } from '@/server/actions/parcel'
import { Search, Package, CheckCircle, Clock, Truck, AlertCircle, Filter } from 'lucide-react'

export default function TodayPage() {
  const [parcels, setParcels] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSigning, setIsSigning] = useState(false)
  
  const { filters, setFilters, showToast, selection, toggleParcelSelection, setSelectedParcel, clearSelection } = useUIStore()
  const { selectedParcelIds } = selection
  
  // 載入今日包裹
  useEffect(() => {
    const loadTodayParcels = async () => {
      setIsLoading(true)
      try {
        // TODO: 實作 getTodayParcels server action
        // const result = await getTodayParcels(filters)
        // if (result.ok) {
        //   setParcels(result.data || [])
        // }
        
        // 暫時使用模擬資料
        setParcels([
          {
            id: '1',
            unitCode: 'A-12F-3',
            address: '台北市信義區信義路五段7號',
            quantity: 1,
            carrier: '黑貓宅急便',
            trackingNumbers: ['1234567890'],
            recipientHint: '王小明',
            status: 'ARRIVED',
            arrivedAt: new Date(),
            notes: ''
          },
          {
            id: '2',
            unitCode: 'B-8F-1',
            address: '台北市信義區信義路五段7號',
            quantity: 2,
            carrier: '新竹物流',
            trackingNumbers: ['0987654321'],
            recipientHint: '李小姐',
            status: 'NOTIFIED',
            arrivedAt: new Date(),
            notes: '易碎品'
          }
        ])
      } catch (error) {
        showToast('載入包裹清單失敗', 'error')
      } finally {
        setIsLoading(false)
      }
    }
    
    loadTodayParcels()
  }, [filters, showToast])
  
  // 批次簽收
  const handleBatchSign = async () => {
    if (selectedParcelIds.length === 0) {
      showToast('請選擇要簽收的包裹', 'warning')
      return
    }
    
    setIsSigning(true)
    try {
      const formData = new FormData()
      selectedParcelIds.forEach((id, index) => {
        formData.append(`parcelIds[${index}]`, id)
      })
      formData.append('signer', 'Staff') // TODO: 從認證狀態取得
      
      const result = await batchSignParcels(formData)
      
      if (result.ok) {
        showToast(`成功簽收 ${selectedParcelIds.length} 件包裹`, 'success')
        clearSelection()
        // 重新載入包裹清單
        window.location.reload()
      } else {
        showToast(result.message || '簽收失敗', 'error')
      }
    } catch (error) {
      showToast('簽收時發生錯誤', 'error')
    } finally {
      setIsSigning(false)
    }
  }
  
  // 單筆簽收
  const handleSignParcel = async (parcelId: string) => {
    setIsSigning(true)
    try {
      const formData = new FormData()
      formData.append('parcelIds[0]', parcelId)
      formData.append('signer', 'Staff')
      
      const result = await batchSignParcels(formData)
      
      if (result.ok) {
        showToast('包裹簽收成功', 'success')
        setParcels(prev => prev.filter(p => p.id !== parcelId))
      } else {
        showToast(result.message || '簽收失敗', 'error')
      }
    } catch (error) {
      showToast('簽收時發生錯誤', 'error')
    } finally {
      setIsSigning(false)
    }
  }
  
  // 狀態圖示
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'ARRIVED':
        return <Package className="w-4 h-4 text-blue-500" />
      case 'NOTIFIED':
        return <Clock className="w-4 h-4 text-yellow-500" />
      case 'SIGNED':
        return <CheckCircle className="w-4 h-4 text-green-500" />
      case 'RETURN_REQUESTED':
        return <Truck className="w-4 h-4 text-orange-500" />
      case 'RETURNED':
        return <AlertCircle className="w-4 h-4 text-red-500" />
      default:
        return <Package className="w-4 h-4 text-gray-500" />
    }
  }
  
  // 狀態文字
  const getStatusText = (status: string) => {
    switch (status) {
      case 'ARRIVED':
        return '已到貨'
      case 'NOTIFIED':
        return '已通知'
      case 'SIGNED':
        return '已簽收'
      case 'RETURN_REQUESTED':
        return '申請退貨'
      case 'RETURNED':
        return '已退貨'
      default:
        return '未知狀態'
    }
  }
  
  // 篩選包裹
  const filteredParcels = parcels.filter(parcel => {
    if (filters.search && !parcel.unitCode.toLowerCase().includes(filters.search.toLowerCase()) &&
        !parcel.address.toLowerCase().includes(filters.search.toLowerCase()) &&
        !parcel.recipientHint?.toLowerCase().includes(filters.search.toLowerCase())) {
      return false
    }
    if (filters.status && parcel.status !== filters.status) {
      return false
    }
    if (filters.carrier && !parcel.carrier?.toLowerCase().includes(filters.carrier.toLowerCase())) {
      return false
    }
    return true
  })
  
  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">載入中...</p>
        </div>
      </div>
    )
  }
  
  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        
        {/* 篩選與操作列 */}
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                  <Input
                    placeholder="搜尋戶別、地址或收件人..."
                    value={filters.search}
                    onChange={(e) => setFilters({ search: e.target.value })}
                    className="pl-10"
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <select
                  value={filters.status || ''}
                  onChange={(e) => setFilters({ status: e.target.value || null })}
                  className="px-3 py-2 border border-input rounded-md bg-background"
                >
                  <option value="">全部狀態</option>
                  <option value="ARRIVED">已到貨</option>
                  <option value="NOTIFIED">已通知</option>
                  <option value="SIGNED">已簽收</option>
                  <option value="RETURN_REQUESTED">申請退貨</option>
                  <option value="RETURNED">已退貨</option>
                </select>
                <Button
                  variant="outline"
                  onClick={handleBatchSign}
                  disabled={selectedParcelIds.length === 0 || isSigning}
                >
                  {isSigning ? '簽收中...' : `批次簽收 (${selectedParcelIds.length})`}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
        
        {/* 包裹清單 */}
        <div className="space-y-4">
          {filteredParcels.length === 0 ? (
            <Card>
              <CardContent className="pt-6">
                <div className="text-center py-8">
                  <Package className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-medium mb-2">沒有找到包裹</h3>
                  <p className="text-muted-foreground">
                    {filters.search || filters.status ? '請調整篩選條件' : '今日尚未有包裹到貨'}
                  </p>
                </div>
              </CardContent>
            </Card>
          ) : (
            filteredParcels.map((parcel) => (
              <Card key={parcel.id} className="hover:shadow-md transition-shadow">
                <CardContent className="pt-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        {getStatusIcon(parcel.status)}
                        <h3 className="font-medium">{parcel.unitCode}</h3>
                        <span className="text-sm text-muted-foreground">
                          {getStatusText(parcel.status)}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground mb-2">
                        {parcel.address}
                      </p>
                      <div className="flex flex-wrap gap-4 text-sm">
                        <span>件數: {parcel.quantity}</span>
                        {parcel.carrier && <span>承運商: {parcel.carrier}</span>}
                        {parcel.recipientHint && <span>收件人: {parcel.recipientHint}</span>}
                        <span>
                          到貨時間: {new Date(parcel.arrivedAt).toLocaleString('zh-TW')}
                        </span>
                      </div>
                      {parcel.trackingNumbers && parcel.trackingNumbers.length > 0 && (
                        <div className="mt-2">
                          <p className="text-sm font-medium mb-1">追蹤碼:</p>
                          <div className="flex flex-wrap gap-2">
                            {parcel.trackingNumbers.map((tracking: string, index: number) => (
                              <span
                                key={index}
                                className="px-2 py-1 bg-muted rounded text-xs font-mono"
                              >
                                {tracking}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      {parcel.notes && (
                        <p className="text-sm text-muted-foreground mt-2">
                          備註: {parcel.notes}
                        </p>
                      )}
                    </div>
                    <div className="flex gap-2 ml-4">
                      <input
                        type="checkbox"
                        checked={selectedParcelIds.includes(parcel.id)}
                        onChange={() => toggleParcelSelection(parcel.id)}
                        className="rounded border-input"
                      />
                      {parcel.status !== 'SIGNED' && (
                        <Button
                          size="sm"
                          onClick={() => handleSignParcel(parcel.id)}
                          disabled={isSigning}
                        >
                          簽收
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
        
        {/* 統計資訊 */}
        <Card className="mt-6">
          <CardContent className="pt-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
              <div>
                <p className="text-2xl font-bold text-blue-500">
                  {parcels.filter(p => p.status === 'ARRIVED').length}
                </p>
                <p className="text-sm text-muted-foreground">已到貨</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-yellow-500">
                  {parcels.filter(p => p.status === 'NOTIFIED').length}
                </p>
                <p className="text-sm text-muted-foreground">已通知</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-green-500">
                  {parcels.filter(p => p.status === 'SIGNED').length}
                </p>
                <p className="text-sm text-muted-foreground">已簽收</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-orange-500">
                  {parcels.filter(p => p.status === 'RETURN_REQUESTED').length}
                </p>
                <p className="text-sm text-muted-foreground">申請退貨</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
