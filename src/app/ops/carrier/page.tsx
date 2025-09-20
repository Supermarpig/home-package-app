'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useUIStore } from '@/stores/ui'
import { ParcelIntakeSchema, type ParcelIntakeForm } from '@/schemas/parcel'
import { createParcelIntake } from '@/server/actions/parcel'
import { Package, Plus, CheckCircle } from 'lucide-react'

// 承運商選項
const carrierOptions = [
  { value: '黑貓宅急便', label: '黑貓宅急便' },
  { value: '新竹物流', label: '新竹物流' },
  { value: '宅配通', label: '宅配通' },
  { value: '嘉里大榮', label: '嘉里大榮' },
  { value: '台灣宅配', label: '台灣宅配' },
  { value: '順豐速運', label: '順豐速運' },
  { value: 'DHL', label: 'DHL' },
  { value: 'FedEx', label: 'FedEx' },
  { value: 'UPS', label: 'UPS' },
  { value: '郵局', label: '中華郵政' },
  { value: '其他', label: '其他' }
]



export default function CarrierPage() {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showSuccess, setShowSuccess] = useState(false)
  const [showUnitModal, setShowUnitModal] = useState(false)
  const [selectedStreet, setSelectedStreet] = useState<'福德街' | '373巷' | null>(null)
  const [selectedAddress, setSelectedAddress] = useState<string>('')
  
  const { showToast } = useUIStore()
  
  const form = useForm<ParcelIntakeForm>({
    resolver: zodResolver(ParcelIntakeSchema),
    defaultValues: {
      unitId: '',
      quantity: 1,
      carrier: '',
      trackingNumbers: [],
      recipientHint: '',
      notes: '',
      notifyNow: true
    } as ParcelIntakeForm
  })
  
  // 生成地址按鈕選項
  const generateAddressButtons = (street: '福德街' | '373巷') => {
    const numbers = street === '福德街' 
      ? [375, 377, 379, 381, 383,'383-1', 385,'385-1', 387,'387-1', 389,'389-1', 391, 393, 395,'395-1', 397, 399, 401, 403, 405,'405-1', 407, 409, 411,'411-1', 413, 415, 417, 419, 421, 423, 425, 427, 429, 431, 433, 435, 437, 439, 441,'441-1', 443, 445, 447, 449, 451, 453, 455, 457, 459, 461, 463, 465, 467, 469,'469-1', 471, 473]
      : [1, 3, 5, 7, 9, '9-1', 11, 13, 15, '15-1', 17, 19, 21, '21-1', '21-2', '21-3', 23, '23-1', 25, 27, 29, '29-1', 31, 33, 35, '35-1', 37, 39, 41,'41-1', 43, 45, 47, '47-1', 49, 51, 53,'53-1', 55, 57, 59,'59-1', 61, 63]
    
    const buttons: { value: string; label: string }[] = []
    
    // 處理所有號碼（包含一般號碼和號碼之一）
    numbers.forEach(number => {
      buttons.push({
        value: `${street}${number}號`,
        label: `${street}${number}號`
      })
    })
    
    return buttons
  }
  
  const fudeStreetButtons = generateAddressButtons('福德街')
  const alley373Buttons = generateAddressButtons('373巷')
  
  // 生成樓層按鈕（1-18樓）
  const floorButtons = Array.from({ length: 18 }, (_, i) => ({
    value: `${i + 1}樓`,
    label: `${i + 1}樓`
  }))
  
  // 選擇完整戶別
  const selectUnit = (street: string, floor: string) => {
    const fullAddress = `${street}${floor}`
    form.setValue('unitId', fullAddress)
    setShowUnitModal(false)
    setSelectedStreet(null)
    setSelectedAddress('')
  }
  
  
  // 提交表單
  const onSubmit = async (data: ParcelIntakeForm) => {
    setIsSubmitting(true)
    try {
      const formData = new FormData()
      formData.append('unitId', data.unitId)
      formData.append('quantity', data.quantity.toString())
      if (data.carrier) formData.append('carrier', data.carrier)
      if (data.trackingNumbers) {
        data.trackingNumbers.forEach((tracking, index) => {
          formData.append(`trackingNumbers[${index}]`, tracking)
        })
      }
      if (data.recipientHint) formData.append('recipientHint', data.recipientHint)
      if (data.notes) formData.append('notes', data.notes)
      formData.append('notifyNow', data.notifyNow.toString())
      
      const result = await createParcelIntake(formData)
      
      if (result.ok) {
        setShowSuccess(true)
        form.reset()
        showToast('包裹登錄成功！', 'success')
        
        // 3秒後隱藏成功訊息
        setTimeout(() => setShowSuccess(false), 3000)
      } else {
        showToast(result.message || '登錄失敗', 'error')
      }
    } catch {
      showToast('登錄時發生錯誤', 'error')
    } finally {
      setIsSubmitting(false)
    }
  }
  
  // 新增追蹤碼
  const addTrackingNumber = () => {
    const current = form.getValues('trackingNumbers') || []
    form.setValue('trackingNumbers', [...current, ''])
  }
  
  // 移除追蹤碼
  const removeTrackingNumber = (index: number) => {
    const current = form.getValues('trackingNumbers') || []
    form.setValue('trackingNumbers', current.filter((_, i) => i !== index))
  }
  
  // 更新追蹤碼
  const updateTrackingNumber = (index: number, value: string) => {
    const current = form.getValues('trackingNumbers') || []
    const updated = [...current]
    updated[index] = value
    form.setValue('trackingNumbers', updated)
  }
  
  if (showSuccess) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <div className="text-center">
              <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
              <h2 className="text-2xl font-bold mb-2">登錄成功！</h2>
              <p className="text-muted-foreground mb-6">
                包裹已成功登錄，住戶將收到通知
              </p>
              <div className="space-y-2">
                <Button 
                  onClick={() => setShowSuccess(false)}
                  className="w-full"
                >
                  再登錄一筆
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => window.location.href = '/ops/today'}
                  className="w-full"
                >
                  查看今日清單
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }
  
  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="w-5 h-5" />
                包裹資訊
              </CardTitle>
              <CardDescription>
                請填寫包裹相關資訊，標示 * 為必填欄位
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                {/* 戶別選擇 */}
                <div className="space-y-2">
                  <label className="text-sm font-medium">
                    戶別 <span className="text-red-500">*</span>
                  </label>
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <Input
                        placeholder="已選擇的戶別"
                        value={form.watch('unitId')}
                        readOnly
                        className="flex-1"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setShowUnitModal(true)}
                      >
                        選擇戶別
                      </Button>
                    </div>
                    {form.formState.errors.unitId && (
                      <p className="text-sm text-red-500">
                        {form.formState.errors.unitId.message}
                      </p>
                    )}
                  </div>
                </div>
                
                {/* 件數 */}
                <div className="space-y-2">
                  <label className="text-sm font-medium">
                    件數 <span className="text-red-500">*</span>
                  </label>
                  <Input
                    type="number"
                    min="1"
                    {...form.register('quantity', { valueAsNumber: true })}
                    className="w-24"
                  />
                  {form.formState.errors.quantity && (
                    <p className="text-sm text-red-500">
                      {form.formState.errors.quantity.message}
                    </p>
                  )}
                </div>
                
                {/* 承運商 */}
                <div className="space-y-2">
                  <label className="text-sm font-medium">承運商</label>
                  <Select onValueChange={(value) => form.setValue('carrier', value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="請選擇承運商" />
                    </SelectTrigger>
                    <SelectContent>
                      {carrierOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                {/* 追蹤碼 */}
                <div className="space-y-2">
                  <label className="text-sm font-medium">追蹤碼</label>
                  <div className="space-y-2">
                    {(form.watch('trackingNumbers') || []).map((tracking, index) => (
                      <div key={index} className="flex gap-2">
                        <Input
                          placeholder="輸入追蹤碼"
                          value={tracking}
                          onChange={(e) => updateTrackingNumber(index, e.target.value)}
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => removeTrackingNumber(index)}
                        >
                          移除
                        </Button>
                      </div>
                    ))}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={addTrackingNumber}
                      className="w-full"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      新增追蹤碼
                    </Button>
                  </div>
                </div>
                
                {/* 收件人提示 */}
                <div className="space-y-2">
                  <label className="text-sm font-medium">收件人提示</label>
                  <Input
                    placeholder="例：王小明、王先生、後四碼1234..."
                    {...form.register('recipientHint')}
                  />
                </div>
                
                {/* 備註 */}
                <div className="space-y-2">
                  <label className="text-sm font-medium">備註</label>
                  <textarea
                    className="w-full min-h-[80px] px-3 py-2 border border-input rounded-md resize-none focus:outline-none focus:ring-2 focus:ring-ring"
                    placeholder="其他備註資訊..."
                    {...form.register('notes')}
                  />
                </div>
                
                {/* 立即通知 */}
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="notifyNow"
                    {...form.register('notifyNow')}
                    className="rounded border-input"
                  />
                  <label htmlFor="notifyNow" className="text-sm font-medium">
                    立即通知住戶
                  </label>
                </div>
                
                {/* 提交按鈕 */}
                <div className="flex gap-4 pt-6">
                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex-1 h-12 text-base font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98] rounded-lg border-0"
                  >
                    {isSubmitting ? (
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        登錄中...
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                        </svg>
                        登錄包裹
                      </div>
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => form.reset()}
                    disabled={isSubmitting}
                    className="px-6 h-12 text-base font-medium border-gray-300 hover:border-gray-400 hover:bg-gray-50 transition-all duration-200 rounded-lg"
                  >
                    <div className="flex items-center gap-2">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                      </svg>
                      重設
                    </div>
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
      
      {/* 戶別選擇 Dialog */}
      <Dialog open={showUnitModal} onOpenChange={setShowUnitModal}>
        <DialogContent className="max-w-5xl max-h-[85vh] p-0 bg-white">
          <DialogHeader className="px-6 py-4 border-b bg-gradient-to-r from-blue-50 to-indigo-50">
            <DialogTitle className="text-xl font-bold text-gray-800">選擇戶別</DialogTitle>
          </DialogHeader>
          
          <div className="p-6">
            {!selectedStreet ? (
              // 選擇街道
              <div className="space-y-6">
                <div className="text-center">
                  <h4 className="text-lg font-semibold text-gray-700 mb-2">請選擇街道</h4>
                  <p className="text-gray-500">選擇要登錄包裹的街道</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-2xl mx-auto">
                  <Button
                    variant="outline"
                    className="h-20 text-lg font-medium hover:bg-blue-50 hover:border-blue-300 transition-all duration-200"
                    onClick={() => setSelectedStreet('福德街')}
                  >
                    <div className="flex flex-col items-center gap-2">
                      <span className="text-2xl">🏢</span>
                      <span>福德街</span>
                    </div>
                  </Button>
                  <Button
                    variant="outline"
                    className="h-20 text-lg font-medium hover:bg-green-50 hover:border-green-300 transition-all duration-200"
                    onClick={() => setSelectedStreet('373巷')}
                  >
                    <div className="flex flex-col items-center gap-2">
                      <span className="text-2xl">🏘️</span>
                      <span>373巷</span>
                    </div>
                  </Button>
                </div>
              </div>
            ) : (
              // 選擇地址號碼
              <div className="space-y-6">
                <div className="flex items-center gap-3 mb-6">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setSelectedStreet(null)
                      setSelectedAddress('')
                    }}
                    className="hover:bg-gray-100"
                  >
                    ← 返回
                  </Button>
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">{selectedStreet === '福德街' ? '🏢' : '🏘️'}</span>
                    <h4 className="text-lg font-semibold text-gray-700">選擇 {selectedStreet} 地址</h4>
                  </div>
                </div>
                
                <div className="space-y-6">
                  <div>
                    <h5 className="text-sm font-medium text-gray-600 mb-3">地址號碼</h5>
                    <div className="grid grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2 max-h-48 overflow-y-auto p-3 border rounded-lg bg-gray-50/50">
                      {(selectedStreet === '福德街' ? fudeStreetButtons : alley373Buttons).map((button) => (
                        <Button
                          key={button.value}
                          variant={selectedAddress === button.value ? "default" : "outline"}
                          size="sm"
                          onClick={() => setSelectedAddress(button.value)}
                          className={`text-xs h-8 min-w-0 whitespace-nowrap transition-all duration-200 ${
                            selectedAddress === button.value 
                              ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-md' 
                              : 'hover:bg-white hover:shadow-sm'
                          }`}
                        >
                          {button.label}
                        </Button>
                      ))}
                    </div>
                  </div>
                  
                  {selectedAddress && (
                    <div className="border-t pt-6">
                      <h5 className="text-sm font-medium text-gray-600 mb-3">樓層</h5>
                      <div className="grid grid-cols-6 md:grid-cols-9 lg:grid-cols-12 gap-2 max-h-32 overflow-y-auto p-3 border rounded-lg bg-gray-50/50">
                        {floorButtons.map((button) => (
                          <Button
                            key={button.value}
                            variant="outline"
                            size="sm"
                            className="text-xs h-8 hover:bg-white hover:shadow-sm transition-all duration-200"
                            onClick={() => selectUnit(selectedAddress, button.value)}
                          >
                            {button.label}
                          </Button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
