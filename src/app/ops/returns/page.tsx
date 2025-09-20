'use client'

import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { useUIStore } from '@/stores/ui'
import { ReturnRequestSchema, type ReturnRequestForm } from '@/schemas/parcel'
import { createReturnRequest, markReturned } from '@/server/actions/parcel'
import { Search, Package, Truck, CheckCircle, AlertCircle, Clock } from 'lucide-react'

export default function ReturnsPage() {
  const [returns, setReturns] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [showCreateForm, setShowCreateForm] = useState(false)
  
  const { showToast } = useUIStore()
  
  const form = useForm<ReturnRequestForm>({
    resolver: zodResolver(ReturnRequestSchema),
    defaultValues: {
      parcelId: '',
      reason: '',
      carrier: '',
      notes: ''
    }
  })
  
  // 載入退貨清單
  useEffect(() => {
    const loadReturns = async () => {
      setIsLoading(true)
      try {
        // TODO: 實作 getReturns server action
        // const result = await getReturns()
        // if (result.ok) {
        //   setReturns(result.data || [])
        // }
        
        // 暫時使用模擬資料
        setReturns([
          {
            id: '1',
            parcelId: 'parcel-1',
            unitCode: 'A-12F-3',
            address: '台北市信義區信義路五段7號',
            recipientHint: '王小明',
            reason: '收件人拒收',
            carrier: '黑貓宅急便',
            returnTracking: 'RT1234567890',
            status: 'REQUESTED',
            createdAt: new Date(),
            notes: '收件人不在家'
          },
          {
            id: '2',
            parcelId: 'parcel-2',
            unitCode: 'B-8F-1',
            address: '台北市信義區信義路五段7號',
            recipientHint: '李小姐',
            reason: '包裹損壞',
            carrier: '新竹物流',
            returnTracking: '',
            status: 'IN_PROGRESS',
            createdAt: new Date(),
            notes: '外包裝破損'
          }
        ])
      } catch (error) {
        showToast('載入退貨清單失敗', 'error')
      } finally {
        setIsLoading(false)
      }
    }
    
    loadReturns()
  }, [showToast])
  
  // 建立退貨申請
  const onSubmit = async (data: ReturnRequestForm) => {
    try {
      const formData = new FormData()
      formData.append('parcelId', data.parcelId)
      formData.append('reason', data.reason)
      if (data.carrier) formData.append('carrier', data.carrier)
      if (data.notes) formData.append('notes', data.notes)
      
      const result = await createReturnRequest(formData)
      
      if (result.ok) {
        showToast('退貨申請建立成功', 'success')
        form.reset()
        setShowCreateForm(false)
        // 重新載入退貨清單
        window.location.reload()
      } else {
        showToast(result.message || '建立退貨申請失敗', 'error')
      }
    } catch (error) {
      showToast('建立退貨申請時發生錯誤', 'error')
    }
  }
  
  // 標記退貨完成
  const handleMarkReturned = async (returnId: string) => {
    try {
      const formData = new FormData()
      formData.append('returnId', returnId)
      const result = await markReturned(formData)
      
      if (result.ok) {
        showToast('退貨完成標記成功', 'success')
        setReturns(prev => prev.map(r => 
          r.id === returnId ? { ...r, status: 'COMPLETED' } : r
        ))
      } else {
        showToast(result.message || '標記退貨完成失敗', 'error')
      }
    } catch (error) {
      showToast('標記退貨完成時發生錯誤', 'error')
    }
  }
  
  // 狀態圖示
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'REQUESTED':
        return <Clock className="w-4 h-4 text-yellow-500" />
      case 'IN_PROGRESS':
        return <Truck className="w-4 h-4 text-blue-500" />
      case 'COMPLETED':
        return <CheckCircle className="w-4 h-4 text-green-500" />
      case 'FAILED':
        return <AlertCircle className="w-4 h-4 text-red-500" />
      default:
        return <Package className="w-4 h-4 text-gray-500" />
    }
  }
  
  // 狀態文字
  const getStatusText = (status: string) => {
    switch (status) {
      case 'REQUESTED':
        return '已申請'
      case 'IN_PROGRESS':
        return '處理中'
      case 'COMPLETED':
        return '已完成'
      case 'FAILED':
        return '失敗'
      default:
        return '未知狀態'
    }
  }
  
  // 退貨原因選項
  const returnReasons = [
    '收件人拒收',
    '包裹損壞',
    '地址錯誤',
    '收件人不在',
    '其他'
  ]
  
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
        <div className="mb-8">
          <div className="flex justify-between items-center">
            <Button onClick={() => setShowCreateForm(true)}>
              新增退貨申請
            </Button>
          </div>
        </div>
        
        {/* 建立退貨申請表單 */}
        {showCreateForm && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>新增退貨申請</CardTitle>
              <CardDescription>
                請填寫退貨相關資訊
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">
                      包裹 ID <span className="text-red-500">*</span>
                    </label>
                    <Input
                      placeholder="輸入包裹 ID"
                      {...form.register('parcelId')}
                    />
                    {form.formState.errors.parcelId && (
                      <p className="text-sm text-red-500">
                        {form.formState.errors.parcelId.message}
                      </p>
                    )}
                  </div>
                  
                  <div className="space-y-2">
                    <label className="text-sm font-medium">
                      退貨原因 <span className="text-red-500">*</span>
                    </label>
                    <select
                      {...form.register('reason')}
                      className="w-full px-3 py-2 border border-input rounded-md bg-background"
                    >
                      <option value="">請選擇退貨原因</option>
                      {returnReasons.map((reason) => (
                        <option key={reason} value={reason}>
                          {reason}
                        </option>
                      ))}
                    </select>
                    {form.formState.errors.reason && (
                      <p className="text-sm text-red-500">
                        {form.formState.errors.reason.message}
                      </p>
                    )}
                  </div>
                  
                  <div className="space-y-2">
                    <label className="text-sm font-medium">承運商</label>
                    <Input
                      placeholder="例：黑貓宅急便、新竹物流..."
                      {...form.register('carrier')}
                    />
                  </div>
                  
                </div>
                
                <div className="space-y-2">
                  <label className="text-sm font-medium">備註</label>
                  <textarea
                    className="w-full min-h-[80px] px-3 py-2 border border-input rounded-md resize-none focus:outline-none focus:ring-2 focus:ring-ring"
                    placeholder="其他備註資訊..."
                    {...form.register('notes')}
                  />
                </div>
                
                <div className="flex gap-4 pt-4">
                  <Button type="submit" className="flex-1">
                    建立退貨申請
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      form.reset()
                      setShowCreateForm(false)
                    }}
                  >
                    取消
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}
        
        {/* 退貨清單 */}
        <div className="space-y-4">
          {returns.length === 0 ? (
            <Card>
              <CardContent className="pt-6">
                <div className="text-center py-8">
                  <Package className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-medium mb-2">沒有退貨記錄</h3>
                  <p className="text-muted-foreground">
                    目前沒有任何退貨申請
                  </p>
                </div>
              </CardContent>
            </Card>
          ) : (
            returns.map((returnItem) => (
              <Card key={returnItem.id} className="hover:shadow-md transition-shadow">
                <CardContent className="pt-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        {getStatusIcon(returnItem.status)}
                        <h3 className="font-medium">{returnItem.unitCode}</h3>
                        <span className="text-sm text-muted-foreground">
                          {getStatusText(returnItem.status)}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground mb-2">
                        {returnItem.address}
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                        <div>
                          <p><span className="font-medium">收件人:</span> {returnItem.recipientHint}</p>
                          <p><span className="font-medium">退貨原因:</span> {returnItem.reason}</p>
                          <p><span className="font-medium">申請時間:</span> {new Date(returnItem.createdAt).toLocaleString('zh-TW')}</p>
                        </div>
                        <div>
                          {returnItem.carrier && (
                            <p><span className="font-medium">承運商:</span> {returnItem.carrier}</p>
                          )}
                          {returnItem.returnTracking && (
                            <p><span className="font-medium">退貨追蹤碼:</span> {returnItem.returnTracking}</p>
                          )}
                          {returnItem.notes && (
                            <p><span className="font-medium">備註:</span> {returnItem.notes}</p>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-2 ml-4">
                      {returnItem.status === 'IN_PROGRESS' && (
                        <Button
                          size="sm"
                          onClick={() => handleMarkReturned(returnItem.id)}
                        >
                          標記完成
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
                <p className="text-2xl font-bold text-yellow-500">
                  {returns.filter(r => r.status === 'REQUESTED').length}
                </p>
                <p className="text-sm text-muted-foreground">已申請</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-blue-500">
                  {returns.filter(r => r.status === 'IN_PROGRESS').length}
                </p>
                <p className="text-sm text-muted-foreground">處理中</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-green-500">
                  {returns.filter(r => r.status === 'COMPLETED').length}
                </p>
                <p className="text-sm text-muted-foreground">已完成</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-red-500">
                  {returns.filter(r => r.status === 'FAILED').length}
                </p>
                <p className="text-sm text-muted-foreground">失敗</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
