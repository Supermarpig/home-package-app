import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import Link from "next/link"

export default function Home() {
  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-foreground mb-4">
            📦 包裹收發系統
          </h1>
          <p className="text-lg text-muted-foreground">
            智慧包裹管理系統 - 快速登錄、即時通知、便捷簽收
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>快速登錄</CardTitle>
              <CardDescription>
                快遞員可快速登錄包裹，支援掃碼輸入
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Link href="/ops/carrier">
                <Button className="w-full">
                  開始登錄包裹
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>今日清單</CardTitle>
              <CardDescription>
                查看今日到貨包裹，支援批次簽收
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Link href="/ops/today">
                <Button variant="outline" className="w-full">
                  查看今日包裹
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>我的包裹</CardTitle>
              <CardDescription>
                住戶可查看個人包裹狀態並簽收
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Link href="/user/me">
                <Button variant="outline" className="w-full">
                  查看我的包裹
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>退貨管理</CardTitle>
              <CardDescription>
                管理包裹退貨申請與追蹤
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Link href="/ops/returns">
                <Button variant="outline" className="w-full">
                  管理退貨
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>

        {/* 管理員入口 */}
        <div className="mt-12 text-center">
          <h2 className="text-2xl font-semibold mb-4">管理功能</h2>
          <div className="flex justify-center gap-4">
            <Link href="/admin">
              <Button variant="outline">
                系統管理
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}