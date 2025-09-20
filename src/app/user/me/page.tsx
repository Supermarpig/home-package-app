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
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        
        {/* 通知設定 */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="w-5 h-5" />
              通知設定
            </CardTitle>
            <CardDescription>
              設定您希望接收通知的方式
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* Email 設定 */}
              <div className="flex items-center gap-4">
                <Mail className="w-5 h-5 text-muted-foreground" />
                <div className="flex-1">
                  <p className="font-medium">Email 通知</p>
                  <p className="text-sm text-muted-foreground">
                    {settings.email.enabled ? `已綁定: ${settings.email.address}` : '尚未綁定 Email'}
                  </p>
                </div>
                {!settings.email.enabled && (
                  <div className="flex gap-2">
                    <Input
                      placeholder="輸入 Email 地址"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-64"
                    />
                    <Button onClick={handleBindEmail} size="sm">
                      綁定
                    </Button>
                  </div>
                )}
              </div>
              
              {/* LINE 設定 */}
              <div className="flex items-center gap-4">
                <MessageCircle className="w-5 h-5 text-muted-foreground" />
                <div className="flex-1">
                  <p className="font-medium">LINE 通知</p>
                  <p className="text-sm text-muted-foreground">
                    {settings.line.enabled ? `已綁定: ${settings.line.userId}` : '尚未綁定 LINE'}
                  </p>
                </div>
                {!settings.line.enabled && (
                  <div className="flex gap-2">
                    <Input
                      placeholder="輸入 LINE User ID"
                      value={lineUserId}
                      onChange={(e) => setLineUserId(e.target.value)}
                      className="w-64"
                    />
                    <Button onClick={handleBindLine} size="sm">
                      綁定
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
        
        {/* 待簽收包裹 */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>待簽收包裹 ({pendingParcels.length})</CardTitle>
            <CardDescription>
              請及時簽收您的包裹
            </CardDescription>
          </CardHeader>
          <CardContent>
            {pendingParcels.length === 0 ? (
              <div className="text-center py-8">
                <Package className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">沒有待簽收包裹</h3>
                <p className="text-muted-foreground">
                  目前沒有需要簽收的包裹
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {pendingParcels.map((parcel) => (
                  <div key={parcel.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-3">
                      {getStatusIcon(parcel.status)}
                      <div>
                        <h3 className="font-medium">{parcel.unitCode}</h3>
                        <p className="text-sm text-muted-foreground">
                          {parcel.carrier} • {parcel.quantity} 件
                        </p>
                        <p className="text-sm text-muted-foreground">
                          到貨時間: {new Date(parcel.arrivedAt).toLocaleString('zh-TW')}
                        </p>
                      </div>
                    </div>
                    <Button
                      onClick={() => handleSignParcel(parcel.id)}
                      size="sm"
                    >
                      簽收
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
        
        {/* 已簽收包裹 */}
        <Card>
          <CardHeader>
            <CardTitle>已簽收包裹 ({signedParcels.length})</CardTitle>
            <CardDescription>
              您已簽收的包裹記錄
            </CardDescription>
          </CardHeader>
          <CardContent>
            {signedParcels.length === 0 ? (
              <div className="text-center py-8">
                <CheckCircle className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">沒有已簽收包裹</h3>
                <p className="text-muted-foreground">
                  您尚未簽收任何包裹
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {signedParcels.map((parcel) => (
                  <div key={parcel.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-3">
                      {getStatusIcon(parcel.status)}
                      <div>
                        <h3 className="font-medium">{parcel.unitCode}</h3>
                        <p className="text-sm text-muted-foreground">
                          {parcel.carrier} • {parcel.quantity} 件
                        </p>
                        <p className="text-sm text-muted-foreground">
                          簽收時間: {new Date(parcel.signedAt).toLocaleString('zh-TW')}
                        </p>
                      </div>
                    </div>
                    <span className="text-sm text-green-600 font-medium">
                      已簽收
                    </span>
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
