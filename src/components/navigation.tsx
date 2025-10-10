'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Package, Home, Users, Settings, Truck } from 'lucide-react'

const navigation = [
  { name: '首頁', href: '/', icon: Home, title: '包裹收發系統' },
  { name: '快速登錄', href: '/ops/carrier', icon: Package, title: '快速登錄包裹' },
  { name: '今日清單', href: '/ops/today', icon: Package, title: '今日包裹清單' },
  { name: '退貨管理', href: '/ops/returns', icon: Truck, title: '退貨管理' },
  { name: '我的包裹', href: '/user/me', icon: Users, title: '我的包裹' },
  { name: '系統管理', href: '/admin', icon: Settings, title: '系統管理' },
]

export function Navigation() {
  const pathname = usePathname()
  
  // 根據當前路由獲取對應的標題
  const currentPage = navigation.find(item => item.href === pathname)
  const pageTitle = currentPage?.title || '包裹收發系統'

  return (
    <>
      <nav className="bg-white border-b-2 border-gray-200 shadow-sm">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-20 md:h-24">
            <div className="flex items-center space-x-4">
              <Link href="/" className="flex items-center space-x-3 hover:opacity-80 transition-opacity">
                <div className="text-4xl md:text-5xl">📦</div>
                <span className="text-xl md:text-2xl font-bold text-gray-900 hidden sm:inline">{pageTitle}</span>
              </Link>
            </div>
            
            <div className="hidden lg:flex items-center space-x-2">
              {navigation.map((item) => {
                const Icon = item.icon
                const isActive = pathname === item.href
                
                return (
                  <Link key={item.name} href={item.href}>
                    <Button
                      variant={isActive ? 'default' : 'ghost'}
                      size="default"
                      className="flex items-center space-x-2 text-base h-12 px-5"
                    >
                      <Icon className="w-5 h-5" />
                      <span className="font-semibold">{item.name}</span>
                    </Button>
                  </Link>
                )
              })}
            </div>
            
            {/* 手機版選單按鈕 */}
            <div className="lg:hidden">
              <Button variant="outline" size="default" className="h-12 px-4">
                <Package className="w-6 h-6" />
              </Button>
            </div>
          </div>
        </div>
      </nav>
    </>
  )
}
