"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useParcelStore } from "@/stores/parcel";
import { useUIStore } from "@/stores/ui";
import {
  getUnits,
  getResidentsByUnit,
  upsertUnit,
  upsertResident,
} from "@/server/actions/unit";
import {
  getAnnouncements,
  upsertAnnouncement,
  deleteAnnouncement,
} from "@/server/actions/announcement";
import {
  Building,
  Users,
  Megaphone,
  Settings,
  Plus,
  Edit,
  Trash2,
  Search,
  Download,
  Upload,
} from "lucide-react";

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState<
    "units" | "residents" | "announcements" | "settings"
  >("units");
  const [isLoading, setIsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);

  const { units, residents, setUnits, setResidents } = useParcelStore();
  const { showToast } = useUIStore();

  // 載入資料
  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      try {
        // 載入戶別清單
        const unitsResult = await getUnits();
        if (unitsResult.ok) {
          setUnits(unitsResult.data || []);
        }

        // 載入公告清單
        const announcementsResult = await getAnnouncements();
        if (announcementsResult.ok) {
          // TODO: 設定公告到 store
        }
      } catch (error) {
        showToast("載入資料失敗", "error");
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, [setUnits, showToast]);

  // 載入住戶清單
  const loadResidents = async (unitId: string) => {
    try {
      const result = await getResidentsByUnit(unitId);
      if (result.ok) {
        setResidents(result.data || []);
      }
    } catch (error) {
      showToast("載入住戶清單失敗", "error");
    }
  };

  // 建立或更新戶別
  const handleUpsertUnit = async (data: any) => {
    try {
      const result = await upsertUnit(data);
      if (result.ok) {
        showToast("戶別儲存成功", "success");
        setShowForm(false);
        setEditingItem(null);
        // 重新載入戶別清單
        const unitsResult = await getUnits();
        if (unitsResult.ok) {
          setUnits(unitsResult.data || []);
        }
      } else {
        showToast(result.message || "儲存失敗", "error");
      }
    } catch (error) {
      showToast("儲存時發生錯誤", "error");
    }
  };

  // 建立或更新住戶
  const handleUpsertResident = async (data: any) => {
    try {
      const result = await upsertResident(data);
      if (result.ok) {
        showToast("住戶儲存成功", "success");
        setShowForm(false);
        setEditingItem(null);
        // 重新載入住戶清單
        if (data.unitId) {
          loadResidents(data.unitId);
        }
      } else {
        showToast(result.message || "儲存失敗", "error");
      }
    } catch (error) {
      showToast("儲存時發生錯誤", "error");
    }
  };

  // 刪除公告
  const handleDeleteAnnouncement = async (id: string) => {
    if (!confirm("確定要刪除這個公告嗎？")) return;

    try {
      const formData = new FormData();
      formData.append("id", id);
      const result = await deleteAnnouncement(formData);
      if (result.ok) {
        showToast("公告刪除成功", "success");
        // 重新載入公告清單
        window.location.reload();
      } else {
        showToast(result.message || "刪除失敗", "error");
      }
    } catch (error) {
      showToast("刪除時發生錯誤", "error");
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">載入中...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">

        {/* 標籤頁導航 */}
        <div className="flex space-x-1 mb-6">
          {[
            { id: "units", label: "戶別管理", icon: Building },
            { id: "residents", label: "住戶管理", icon: Users },
            { id: "announcements", label: "公告管理", icon: Megaphone },
            { id: "settings", label: "系統設定", icon: Settings },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                  activeTab === tab.id
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* 戶別管理 */}
        {activeTab === "units" && (
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle>戶別管理</CardTitle>
                  <CardDescription>管理大樓戶別資訊</CardDescription>
                </div>
                <Button onClick={() => setShowForm(true)}>
                  <Plus className="w-4 h-4 mr-2" />
                  新增戶別
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {units.map((unit) => (
                  <div
                    key={unit.id}
                    className="flex items-center justify-between p-4 border rounded-lg"
                  >
                    <div>
                      <h3 className="font-medium">{unit.unitCode}</h3>
                      <p className="text-sm text-muted-foreground">
                        {unit.address}
                      </p>
                      {unit.building && (
                        <p className="text-sm text-muted-foreground">
                          棟別: {unit.building}
                        </p>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setEditingItem(unit);
                          setShowForm(true);
                        }}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* 住戶管理 */}
        {activeTab === "residents" && (
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle>住戶管理</CardTitle>
                  <CardDescription>管理住戶資訊與通知設定</CardDescription>
                </div>
                <Button onClick={() => setShowForm(true)}>
                  <Plus className="w-4 h-4 mr-2" />
                  新增住戶
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {residents.map((resident) => (
                  <div
                    key={resident.id}
                    className="flex items-center justify-between p-4 border rounded-lg"
                  >
                    <div>
                      <h3 className="font-medium">{resident.displayName}</h3>
                      <p className="text-sm text-muted-foreground">
                        {resident.surname} •{" "}
                        {resident.phoneLast4
                          ? `後四碼: ${resident.phoneLast4}`
                          : "無電話"}
                      </p>
                      {resident.email && (
                        <p className="text-sm text-muted-foreground">
                          Email: {resident.email}
                        </p>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setEditingItem(resident);
                          setShowForm(true);
                        }}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* 公告管理 */}
        {activeTab === "announcements" && (
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle>公告管理</CardTitle>
                  <CardDescription>管理系統公告與通知</CardDescription>
                </div>
                <Button onClick={() => setShowForm(true)}>
                  <Plus className="w-4 h-4 mr-2" />
                  新增公告
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {/* 暫時顯示模擬資料 */}
                <div className="text-center py-8">
                  <Megaphone className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-medium mb-2">公告管理功能</h3>
                  <p className="text-muted-foreground">
                    公告管理功能正在開發中
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* 系統設定 */}
        {activeTab === "settings" && (
          <Card>
            <CardHeader>
              <CardTitle>系統設定</CardTitle>
              <CardDescription>管理系統參數與通知設定</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-medium mb-4">資料匯入/匯出</h3>
                  <div className="flex gap-4">
                    <Button variant="outline">
                      <Upload className="w-4 h-4 mr-2" />
                      匯入住戶資料
                    </Button>
                    <Button variant="outline">
                      <Download className="w-4 h-4 mr-2" />
                      匯出包裹資料
                    </Button>
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-medium mb-4">通知設定</h3>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">Email 通知</p>
                        <p className="text-sm text-muted-foreground">
                          SMTP 伺服器設定
                        </p>
                      </div>
                      <Button variant="outline" size="sm">
                        設定
                      </Button>
                    </div>
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">LINE 通知</p>
                        <p className="text-sm text-muted-foreground">
                          LINE Messaging API 設定
                        </p>
                      </div>
                      <Button variant="outline" size="sm">
                        設定
                      </Button>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-medium mb-4">系統維護</h3>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">資料庫備份</p>
                        <p className="text-sm text-muted-foreground">
                          建立系統資料備份
                        </p>
                      </div>
                      <Button variant="outline" size="sm">
                        備份
                      </Button>
                    </div>
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">清理舊資料</p>
                        <p className="text-sm text-muted-foreground">
                          清理過期的通知記錄
                        </p>
                      </div>
                      <Button variant="outline" size="sm">
                        清理
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
