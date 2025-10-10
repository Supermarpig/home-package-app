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
import { Plus } from 'lucide-react'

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
      trackingNumbers: [''],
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
    
    const buttons: { value: string; label: string; displayLabel: string }[] = []
    
    // 處理所有號碼（包含一般號碼和號碼之一）
    numbers.forEach(number => {
      buttons.push({
        value: `${street}${number}號`,
        label: `${street}${number}號`,
        displayLabel: `${number}號` // 簡化顯示，不含街道名稱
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
    // 驗證手機後四碼
    if (!data.trackingNumbers?.[0] || data.trackingNumbers[0].length !== 4) {
      showToast('請輸入完整的手機後四碼（4位數字）', 'error')
      return
    }
    
    // 驗證收件人姓氏
    if (!data.recipientHint || data.recipientHint.trim() === '') {
      showToast('請輸入收件人姓氏', 'error')
      return
    }
    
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
        form.reset({
          unitId: '',
          quantity: 1,
          carrier: '',
          trackingNumbers: [''],
          recipientHint: '',
          notes: '',
          notifyNow: true
        })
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
  
  
  if (showSuccess) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-emerald-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-2xl">
          <CardContent className="pt-8">
            <div className="text-center">
              <div className="text-8xl mb-6">✅</div>
              <h2 className="text-3xl md:text-4xl font-bold mb-4">登錄成功！</h2>
              <p className="text-xl md:text-2xl text-gray-600 mb-8">
                包裹已成功登錄，住戶將收到通知
              </p>
              <div className="space-y-4">
                <Button 
                  onClick={() => setShowSuccess(false)}
                  size="lg"
                  className="w-full text-xl h-16"
                >
                  繼續登錄包裹
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => window.location.href = '/ops/today'}
                  size="lg"
                  className="w-full text-xl h-16"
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
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-3xl mx-auto">
          
          {/* 頁面標題 */}
          <div className="text-center mb-8">
            <div className="text-6xl mb-4">📦</div>
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">
              包裹登錄
            </h1>
            <p className="text-lg md:text-xl text-gray-600">
              請填寫包裹資訊
            </p>
          </div>
          
          <Card>
            <CardHeader>
              <CardTitle>基本資訊</CardTitle>
              <CardDescription>
                標示 <span className="text-red-600 font-bold">*</span> 為必填欄位
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
                {/* 戶別選擇 */}
                <div className="space-y-3">
                  <label className="text-lg md:text-xl font-bold flex items-center gap-2">
                    <span className="text-3xl">🏠</span>
                    戶別 <span className="text-red-600">*</span>
                  </label>
                  <div className="space-y-3">
                    <div className="flex flex-col md:flex-row gap-3">
                      <Input
                        placeholder={form.watch('unitId') || "請點選「選擇戶別」按鈕"}
                        value={form.watch('unitId')}
                        readOnly
                        className="flex-1 text-lg"
                      />
                      <Button
                        type="button"
                        variant="default"
                        size="lg"
                        onClick={() => setShowUnitModal(true)}
                        className="md:w-auto text-lg h-14 px-8"
                      >
                        選擇戶別
                      </Button>
                    </div>
                    {form.formState.errors.unitId && (
                      <p className="text-base text-red-600 font-semibold">
                        ⚠️ {form.formState.errors.unitId.message}
                      </p>
                    )}
                  </div>
                </div>
                
                {/* 收件人姓氏 */}
                <div className="space-y-3">
                  <label className="text-lg md:text-xl font-bold flex items-center gap-2">
                    <span className="text-3xl">👤</span>
                    收件人姓氏 <span className="text-red-600">*</span>
                  </label>
                  <Input
                    placeholder="例：王、李、陳..."
                    {...form.register('recipientHint')}
                    className="text-xl h-14"
                    required
                  />
                  {form.formState.errors.recipientHint && (
                    <p className="text-base text-red-600 font-semibold">
                      ⚠️ {form.formState.errors.recipientHint.message}
                    </p>
                  )}
                </div>
                
                {/* 手機後四碼 */}
                <div className="space-y-3">
                  <label className="text-lg md:text-xl font-bold flex items-center gap-2">
                    <span className="text-3xl">📱</span>
                    手機後四碼 <span className="text-red-600">*</span>
                  </label>
                  <Input
                    placeholder="請輸入4位數字"
                    value={form.watch('trackingNumbers')?.[0] || ''}
                    onChange={(e) => {
                      // 只允許輸入數字且最多4位
                      const value = e.target.value.replace(/\D/g, '').slice(0, 4)
                      form.setValue('trackingNumbers', [value])
                    }}
                    maxLength={4}
                    className="text-xl h-14 text-center tracking-widest"
                    required
                  />
                  {(!form.watch('trackingNumbers')?.[0] || form.watch('trackingNumbers')?.[0].length !== 4) && form.formState.isSubmitted && (
                    <p className="text-base text-red-600 font-semibold">
                      ⚠️ 請輸入完整的4位數字
                    </p>
                  )}
                </div>
                
                {/* 件數 */}
                <div className="space-y-3">
                  <label className="text-lg md:text-xl font-bold flex items-center gap-2">
                    <span className="text-3xl">📦</span>
                    件數 <span className="text-red-600">*</span>
                  </label>
                  <Input
                    type="number"
                    min="1"
                    {...form.register('quantity', { valueAsNumber: true })}
                    className="w-32 text-xl text-center h-14"
                    placeholder="1"
                  />
                  {form.formState.errors.quantity && (
                    <p className="text-base text-red-600 font-semibold">
                      ⚠️ {form.formState.errors.quantity.message}
                    </p>
                  )}
                </div>
                
                {/* 承運商 */}
                <div className="space-y-3">
                  <label className="text-lg md:text-xl font-bold flex items-center gap-2">
                    <span className="text-3xl">🚚</span>
                    承運商
                  </label>
                  <Select onValueChange={(value) => form.setValue('carrier', value)}>
                    <SelectTrigger className="h-14 text-base">
                      <SelectValue placeholder="請選擇承運商" />
                    </SelectTrigger>
                    <SelectContent>
                      {carrierOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value} className="text-base py-3">
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                {/* 備註 */}
                <div className="space-y-3">
                  <label className="text-lg md:text-xl font-bold flex items-center gap-2">
                    <span className="text-3xl">📝</span>
                    備註
                  </label>
                  <textarea
                    className="w-full min-h-[120px] px-4 py-3 text-base border-2 border-gray-300 rounded-lg resize-none focus:outline-none focus:ring-4 focus:ring-blue-200 focus:border-blue-500"
                    placeholder="其他備註資訊..."
                    {...form.register('notes')}
                  />
                </div>
                
                {/* 立即通知 */}
                <div className="flex items-center space-x-3 p-4 border-2 border-gray-200 rounded-lg bg-blue-50">
                  <input
                    type="checkbox"
                    id="notifyNow"
                    {...form.register('notifyNow')}
                    className="w-6 h-6 rounded border-input"
                  />
                  <label htmlFor="notifyNow" className="text-lg font-bold cursor-pointer flex items-center gap-2">
                    <span className="text-2xl">🔔</span>
                    立即通知住戶
                  </label>
                </div>
                
                {/* 提交按鈕 */}
                <div className="flex flex-col md:flex-row gap-4 pt-8">
                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    size="lg"
                    className="flex-1 h-16 md:h-18 text-xl font-bold"
                  >
                    {isSubmitting ? (
                      <div className="flex items-center gap-3">
                        <div className="w-6 h-6 border-3 border-white border-t-transparent rounded-full animate-spin"></div>
                        <span>登錄中...</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">✅</span>
                        <span>登錄包裹</span>
                      </div>
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => form.reset({
                      unitId: '',
                      quantity: 1,
                      carrier: '',
                      trackingNumbers: [''],
                      recipientHint: '',
                      notes: '',
                      notifyNow: true
                    })}
                    disabled={isSubmitting}
                    size="lg"
                    className="md:w-auto h-16 md:h-18 text-xl font-bold px-8"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">↺</span>
                      <span>重設</span>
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
                    <div className="grid grid-cols-5 md:grid-cols-8 lg:grid-cols-10 gap-2 max-h-48 overflow-y-auto p-3 border rounded-lg bg-gray-50/50">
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
                          {button.displayLabel}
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
