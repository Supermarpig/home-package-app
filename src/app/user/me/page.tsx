'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { useParcelStore } from '@/stores/parcel'
import { useNotificationStore } from '@/stores/notification'
import { useUIStore } from '@/stores/ui'
import { signParcel } from '@/server/actions/parcel'
import { bindEmail, bindLine, getNotificationSettings } from '@/server/actions/notification'
import { Package, CheckCircle, Clock, Truck, AlertCircle, Mail, MessageCircle, Settings } from 'lucide-react'

export default function MePage() {
  const [myParcels, setMyParcels] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [showNotificationSettings, setShowNotificationSettings] = useState(false)
  const [email, setEmail] = useState('')
  const [lineUserId, setLineUserId] = useState('')
  
  const { setSelectedParcel } = useParcelStore()
  const { settings, setSettings, updateEmailSettings, updateLineSettings } = useNotificationStore()
  const { showToast } = useUIStore()
  
  // 載入個人包裹
  useEffect(() => {
    const loadMyParcels = async () => {
      setIsLoading(true)
      try {
        // TODO: 實作 getMyParcels server action
        // const result = await getMyParcels()
        // if (result.ok) {
        //   setMyParcels(result.data || [])
        // }
        
        // 暫時使用模擬資料
        setMyParcels([
          {
            id: '1',
            unitCode: 'A-12F-3',
            address: '台北市信義區信義路五段7號',
            quantity: 1,
            carrier: '黑貓宅急便',
            trackingNumbers: ['1234567890'],
            status: 'ARRIVED',
            arrivedAt: new Date(),
            notes: ''
          },
          {
            id: '2',
            unitCode: 'A-12F-3',
            address: '台北市信義區信義路五段7號',
            quantity: 2,
            carrier: '新竹物流',
            trackingNumbers: ['0987654321'],
            status: 'SIGNED',
            arrivedAt: new Date(),
            signedAt: new Date(),
            notes: '已簽收'
          }
        ])
      } catch (error) {
        showToast('載入包裹清單失敗', 'error')
      } finally {
        setIsLoading(false)
      }
    }
    
    loadMyParcels()
  }, [showToast])
  
  // 載入通知設定
  useEffect(() => {
    const loadNotificationSettings = async () => {
      try {
        const result = await getNotificationSettings('current-user') // TODO: 從認證狀態取得實際的 residentId
        if (result.ok && result.data) {
          setSettings(result.data as any)
        }
      } catch (error) {
        console.error('載入通知設定失敗:', error)
      }
    }
    
    loadNotificationSettings()
  }, [setSettings])
  
  // 簽收包裹
  const handleSignParcel = async (parcelId: string) => {
    try {
      const formData = new FormData()
      formData.append('parcelId', parcelId)
      formData.append('signer', 'Resident') // TODO: 從認證狀態取得
      
      const result = await signParcel(formData)
      
      if (result.ok) {
        showToast('包裹簽收成功', 'success')
        setMyParcels(prev => prev.map(p => 
          p.id === parcelId ? { ...p, status: 'SIGNED', signedAt: new Date() } : p
        ))
      } else {
        showToast(result.message || '簽收失敗', 'error')
      }
    } catch (error) {
      showToast('簽收時發生錯誤', 'error')
    }
  }
  
  // 綁定 Email
  const handleBindEmail = async () => {
    if (!email) {
      showToast('請輸入 Email 地址', 'warning')
      return
    }
    
    try {
      const formData = new FormData()
      formData.append('email', email)
      formData.append('enabled', 'true')
      
      const result = await bindEmail(formData)
      
      if (result.ok) {
        showToast('Email 綁定成功', 'success')
        updateEmailSettings(email, true)
        setEmail('')
      } else {
        showToast(result.message || 'Email 綁定失敗', 'error')
      }
    } catch (error) {
      showToast('Email 綁定時發生錯誤', 'error')
    }
  }
  
  // 綁定 LINE
  const handleBindLine = async () => {
    if (!lineUserId) {
      showToast('請輸入 LINE User ID', 'warning')
      return
    }
    
    try {
      const formData = new FormData()
      formData.append('lineUserId', lineUserId)
      formData.append('enabled', 'true')
      
      const result = await bindLine(formData)
      
      if (result.ok) {
        showToast('LINE 綁定成功', 'success')
        updateLineSettings(lineUserId, true)
        setLineUserId('')
      } else {
        showToast(result.message || 'LINE 綁定失敗', 'error')
      }
    } catch (error) {
      showToast('LINE 綁定時發生錯誤', 'error')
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
  const pendingParcels = myParcels.filter(p => p.status === 'ARRIVED' || p.status === 'NOTIFIED')
  const signedParcels = myParcels.filter(p => p.status === 'SIGNED')
  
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
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        
        {/* 通知設定 */}
        <Card className="mb-8">
          <CardHeader>
            <div className="flex items-center gap-3 mb-2">
              <div className="text-4xl">⚙️</div>
              <CardTitle>通知設定</CardTitle>
            </div>
            <CardDescription>
              設定您希望接收通知的方式
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {/* Email 設定 */}
              <div className="p-4 md:p-6 border-2 border-gray-200 rounded-xl bg-gray-50">
                <div className="flex items-start gap-4 mb-4">
                  <Mail className="w-8 h-8 text-blue-600 mt-1" />
                  <div className="flex-1">
                    <p className="text-xl font-bold mb-2">Email 通知</p>
                    <p className="text-base text-gray-600">
                      {settings.email.enabled ? `已綁定: ${settings.email.address}` : '尚未綁定 Email'}
                    </p>
                  </div>
                </div>
                {!settings.email.enabled && (
                  <div className="flex flex-col md:flex-row gap-3 mt-4">
                    <Input
                      placeholder="請輸入您的 Email 地址"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="flex-1"
                      type="email"
                    />
                    <Button onClick={handleBindEmail} size="default" className="md:w-auto">
                      綁定 Email
                    </Button>
                  </div>
                )}
              </div>
              
              {/* LINE 設定 */}
              <div className="p-4 md:p-6 border-2 border-gray-200 rounded-xl bg-gray-50">
                <div className="flex items-start gap-4 mb-4">
                  <MessageCircle className="w-8 h-8 text-green-600 mt-1" />
                  <div className="flex-1">
                    <p className="text-xl font-bold mb-2">LINE 通知</p>
                    <p className="text-base text-gray-600">
                      {settings.line.enabled ? `已綁定: ${settings.line.userId}` : '尚未綁定 LINE'}
                    </p>
                  </div>
                </div>
                {!settings.line.enabled && (
                  <div className="flex flex-col md:flex-row gap-3 mt-4">
                    <Input
                      placeholder="請輸入您的 LINE User ID"
                      value={lineUserId}
                      onChange={(e) => setLineUserId(e.target.value)}
                      className="flex-1"
                    />
                    <Button onClick={handleBindLine} size="default" className="md:w-auto">
                      綁定 LINE
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
        
        {/* 待簽收包裹 */}
        <Card className="mb-8">
          <CardHeader>
            <div className="flex items-center gap-3 mb-2">
              <div className="text-4xl">📦</div>
              <div className="flex-1">
                <CardTitle>待簽收包裹</CardTitle>
                <div className="mt-2">
                  <span className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-blue-600 text-white text-2xl font-bold">
                    {pendingParcels.length}
                  </span>
                </div>
              </div>
            </div>
            <CardDescription>
              請及時簽收您的包裹
            </CardDescription>
          </CardHeader>
          <CardContent>
            {pendingParcels.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-7xl mb-6">✅</div>
                <h3 className="text-2xl font-bold mb-3">沒有待簽收包裹</h3>
                <p className="text-lg text-gray-600">
                  目前沒有需要簽收的包裹
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {pendingParcels.map((parcel) => (
                  <div key={parcel.id} className="p-5 md:p-6 border-2 border-gray-300 rounded-xl bg-gradient-to-br from-blue-50 to-white hover:shadow-lg transition-shadow">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="flex items-start gap-4 flex-1">
                        <div className="text-4xl">📦</div>
                        <div className="flex-1">
                          <h3 className="text-xl font-bold mb-2">{parcel.unitCode}</h3>
                          <div className="space-y-1">
                            <p className="text-base text-gray-700">
                              <span className="font-semibold">承運商：</span>{parcel.carrier}
                            </p>
                            <p className="text-base text-gray-700">
                              <span className="font-semibold">件數：</span>{parcel.quantity} 件
                            </p>
                            <p className="text-base text-gray-600">
                              <span className="font-semibold">到貨：</span>
                              {new Date(parcel.arrivedAt).toLocaleString('zh-TW', {
                                month: 'long',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </p>
                          </div>
                        </div>
                      </div>
                      <Button
                        onClick={() => handleSignParcel(parcel.id)}
                        size="lg"
                        className="w-full md:w-auto text-lg h-14 px-8"
                      >
                        立即簽收
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
        
        {/* 已簽收包裹 */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3 mb-2">
              <div className="text-4xl">✅</div>
              <div className="flex-1">
                <CardTitle>已簽收包裹</CardTitle>
                <div className="mt-2">
                  <span className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-green-600 text-white text-2xl font-bold">
                    {signedParcels.length}
                  </span>
                </div>
              </div>
            </div>
            <CardDescription>
              您已簽收的包裹記錄
            </CardDescription>
          </CardHeader>
          <CardContent>
            {signedParcels.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-7xl mb-6">📭</div>
                <h3 className="text-2xl font-bold mb-3">沒有已簽收包裹</h3>
                <p className="text-lg text-gray-600">
                  您尚未簽收任何包裹
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {signedParcels.map((parcel) => (
                  <div key={parcel.id} className="p-5 md:p-6 border-2 border-gray-200 rounded-xl bg-gray-50 hover:bg-gray-100 transition-colors">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="flex items-start gap-4 flex-1">
                        <div className="text-4xl">✅</div>
                        <div className="flex-1">
                          <h3 className="text-xl font-bold mb-2">{parcel.unitCode}</h3>
                          <div className="space-y-1">
                            <p className="text-base text-gray-700">
                              <span className="font-semibold">承運商：</span>{parcel.carrier}
                            </p>
                            <p className="text-base text-gray-700">
                              <span className="font-semibold">件數：</span>{parcel.quantity} 件
                            </p>
                            <p className="text-base text-gray-600">
                              <span className="font-semibold">簽收時間：</span>
                              {new Date(parcel.signedAt).toLocaleString('zh-TW', {
                                month: 'long',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </p>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 text-green-600">
                        <CheckCircle className="w-8 h-8" />
                        <span className="text-lg font-bold">已簽收</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
