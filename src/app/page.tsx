import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import Link from "next/link"

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50">
      <div className="container mx-auto px-4 py-8 md:py-12">
        {/* 標題區塊 */}
        <div className="text-center mb-12 md:mb-16">
          <div className="inline-block mb-6">
            <div className="text-7xl md:text-8xl mb-4">📦</div>
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4 md:mb-6">
            包裹收發系統
          </h1>
          <p className="text-xl md:text-2xl text-gray-600 max-w-2xl mx-auto leading-relaxed">
            簡單、快速、方便的包裹管理
          </p>
        </div>

        {/* 主要功能卡片 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8 mb-12 max-w-5xl mx-auto">
          {/* 我的包裹 - 最重要的功能放前面 */}
          <Card className="hover:scale-[1.02] transition-transform duration-200">
            <CardHeader>
              <div className="flex items-center gap-4 mb-4">
                <div className="text-5xl">👤</div>
                <CardTitle className="text-3xl">我的包裹</CardTitle>
              </div>
              <CardDescription className="text-lg">
                查看您的包裹，隨時掌握包裹狀態
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Link href="/user/me">
                <Button size="lg" className="w-full text-xl h-16">
                  查看我的包裹
                </Button>
              </Link>
            </CardContent>
          </Card>

          {/* 快速登錄 */}
          <Card className="hover:scale-[1.02] transition-transform duration-200">
            <CardHeader>
              <div className="flex items-center gap-4 mb-4">
                <div className="text-5xl">📝</div>
                <CardTitle className="text-3xl">快速登錄</CardTitle>
              </div>
              <CardDescription className="text-lg">
                管理員登錄新包裹資訊
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Link href="/ops/carrier">
                <Button variant="outline" size="lg" className="w-full text-xl h-16">
                  開始登錄
                </Button>
              </Link>
            </CardContent>
          </Card>

          {/* 今日清單 */}
          <Card className="hover:scale-[1.02] transition-transform duration-200">
            <CardHeader>
              <div className="flex items-center gap-4 mb-4">
                <div className="text-5xl">📋</div>
                <CardTitle className="text-3xl">今日清單</CardTitle>
              </div>
              <CardDescription className="text-lg">
                查看今日所有包裹記錄
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Link href="/ops/today">
                <Button variant="outline" size="lg" className="w-full text-xl h-16">
                  查看清單
                </Button>
              </Link>
            </CardContent>
          </Card>

          {/* 退貨管理 */}
          <Card className="hover:scale-[1.02] transition-transform duration-200">
            <CardHeader>
              <div className="flex items-center gap-4 mb-4">
                <div className="text-5xl">↩️</div>
                <CardTitle className="text-3xl">退貨管理</CardTitle>
              </div>
              <CardDescription className="text-lg">
                處理包裹退貨申請
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Link href="/ops/returns">
                <Button variant="outline" size="lg" className="w-full text-xl h-16">
                  管理退貨
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>

        {/* 管理員入口 */}
        <div className="mt-16 text-center">
          <div className="max-w-md mx-auto">
            <Card>
              <CardHeader>
                <div className="flex items-center gap-4 mb-2 justify-center">
                  <div className="text-4xl">⚙️</div>
                  <CardTitle className="text-2xl">系統管理</CardTitle>
                </div>
                <CardDescription className="text-base">
                  管理員專用功能入口
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Link href="/admin">
                  <Button variant="secondary" size="lg" className="w-full text-lg h-14">
                    進入管理後台
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}