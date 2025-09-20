# 📦 包裹收發系統 – 開發規範（Next.js + Server Actions + Zustand + shadcn/ui + React Hook Form + Zod）

> 本文件整合「戶別（Unit）」與「住戶（Resident）」的實務情境、通知路由、效能與可擴展性。  
> 技術棧：**Next.js App Router + Server Actions**、**Zustand**（UI/暫存狀態）、**shadcn/ui**、**React Hook Form + Zod**（單一驗證來源）、**pnpm**（高效能套件管理器）。

---

## 1) 核心域模型與關係

### 1.1 實體定義

- **Unit（戶別）**

  - 定義：同一地址或門牌/房號的集合識別。例：`A棟-12F-3`、`123號4樓之1`
  - 用途：**包裹預設屬於 Unit**（若未能辨識特定個人）
  - 欄位摘要：`id`、`unitCode`（唯一）、`address`, `building`, `floor`, `room`, `isActive`, `createdAt`, `updatedAt`

- **Resident（住戶）**

  - 定義：屬於某 Unit 的個體（同戶成員可多名）
  - 關係：`Resident` 多對一 `Unit`
  - 欄位摘要：`id`、`unitId`、`displayName`、`surname`、`phoneLast4?`、`email?`、`lineUserId?`、`isActive`, 時戳

- **Parcel（包裹）**

  - 定義：一筆收件紀錄
  - 關聯：**必連到 `unitId`**；可選連到特定 `residentId`（若已明確）
  - 欄位摘要：`id`、`unitId`、`residentId?`、`arrivedAt`、`carrier?`、`trackingNumbers[]`、`quantity`、`status`（`ARRIVED | NOTIFIED | SIGNED | RETURN_REQUESTED | RETURNED`）、`recipientHint?`（紙本慣例：姓氏/後四碼/備註）、`notes?`、操作者與時戳

- **ParcelEvent（包裹事件流）**

  - 定義：紀錄所有狀態轉移與行為（審計可追溯）
  - 欄位摘要：`id`、`parcelId`、`type`（`ARRIVED`/`NOTIFIED`/`SIGNED`/`RETURN_*`/`INTAKE_REVIEW_REQUIRED` 等）、`actorId?`、`payload(JSON)`、`createdAt`

- **Return（退貨）**

  - 欄位摘要：`id`、`parcelId`、`reason`、`carrier?`、`returnTracking?`、`createdBy`、`createdAt`、`closedAt?`

- **Announcement（公告）**

  - 欄位摘要：`id`、`content`、`pinned`、`createdBy`、`createdAt`、`expiresAt?`

- **NotificationEndpoint / ResidentPreference**

  - 統一描述通知目的地與偏好（Email、LINE、群組備援）
  - `ResidentPreference`：每 Resident 之渠道偏好與靜音設定
  - `NotificationEndpoint`：`residentId? | unitId? | groupId?` + `channel`（`EMAIL|LINE_MESSAGING|LINE_NOTIFY`）+ `address`（email or line id）+ `active`

- **NotificationLog / WebhookEvent / JobQueue（擴充）**
  - `NotificationLog`：寄送紀錄與錯誤
  - `WebhookEvent`：LINE Webhook/回覆事件存檔
  - `JobQueue`：非同步通知與重試（避免阻塞 Server Action 回應）

### 1.2 關係準則

- **Parcel → Unit（必填）**；**Parcel → Resident（選填）**
  - 無明確個人時：僅設 `unitId`，通知路由至 **該 Unit 所有活躍 Resident**。
  - 有明確個人時：同時設 `residentId`，通知預設**優先該 Resident**，並依單位策略決定是否抄送 Unit 其他人（可配置）。
- **簽收權限**：同 Unit 任何活躍 Resident 皆可簽收；系統記錄簽收人與關係（本人/代領）。

- [ ] 將 `Parcel.residentId` 調整為 **可空**；新增 **必填** `Parcel.unitId`
- [ ] 若來源資料只寫「姓氏+手機後 4 碼」→ 嘗試歸戶（模糊匹配）；多解時標記 `INTAKE_REVIEW_REQUIRED`

---

## 2) 通知策略與互動流程

### 2.1 渠道選擇

- **LINE Messaging API**
  - 適用：可互動、可按鈕操作（「我知道了」、「申請退貨」）、可 Flex Message
  - 需：Webhook 端點、綁定 LINE userId、權杖輪替
- **LINE Notify**
  - 適用：**快速單向**通知，個人或群組；部署簡單
  - 限制：無互動，無 user-level 會話狀態
- **Email（SMTP）**
  - 適用：正式回執、補充資訊與連結

### 2.2 路由準則

1. 包裹登錄（`ARRIVED`）

   - 若 `residentId` 存在：向該 Resident 首選渠道推播；可設定**同步抄送**同 Unit 其他活躍 Resident
   - 若 `residentId` 空：向 **Unit 全體活躍 Resident** 推播
   - 可設定「立刻通知 / 批次彙整」策略

2. 簽收（`SIGNED`）

   - 向簽收人與（可選）Unit 其他人寄回執
   - 附「退貨/問題回報」捷徑

3. 退貨（`RETURN_*`）
   - 建立與完成時分別通知

### 2.3 互動設計（LINE Messaging）

- 訊息按鈕：
  - 「我知道了」→ 記錄已讀/已知悉（非簽收）
  - 「我要簽收」→ 引導至簽收頁/一次性簽收連結
  - 「申請退貨」→ 建立 `RETURN_REQUESTED`
- Webhook 事件處理：
  - 驗證使用者與 `Resident` 綁定
  - 解析意圖 → 映射至 Server Actions：`ackParcelNotification`、`requestReturnFromLine`、`openSignLink`
- 一次性簽收連結（安全）：

  - 短期有效、單用途 Token（綁定 `parcelId`, `unitId`, `residentId?`, `action`, `exp`）
  - 使用後即作廢；所有操作寫入 `ParcelEvent`

- [ ] 設計 **通知去重**（同事件+時間窗）與 **重試（退避）**
- [ ] 建立 `NotificationPolicy` 設定：Unit 層級抄送行為、夜間靜音、彙整時段

---

## 3) 路由/頁面規格（App Router）

### 3.1 `/` 首頁（公告 + 今日概況）

- 公告清單、置頂、過期處理
- 今日概況卡片：到貨/簽收/退貨件數（Unit 聚合）
- 權限：未登入僅公告；Staff/Admin 顯示營運盒

### 3.2 `/carrier` 快速登錄（Courier/Staff）

- Unit 選擇：搜尋（unitCode/地址/住戶姓氏+後四碼）、清晰大按鈕
- 表單欄位：`unit`（必填）、`quantity`（預設 1）、`carrier?`、`trackingNumbers[]?`、`recipientHint?`、`notes?`、`notifyNow?`
- 成功後：可「再登錄一筆」或「返回今日清單」
- Server Action：`createParcelIntake`（**僅排隊通知，不阻塞**）

### 3.3 `/today` 今日清單（Staff/Resident）

- Staff：全站/指定棟別/Unit 篩選；Resident：僅自身 Unit（或僅自身包裹）視政策
- 支援 **Server-side 分頁/篩選/排序**；**游標分頁**（`arrivedAt, id`）
- 批次簽收（多選）、簽收回執觸發
- Server Actions：`signParcel`、`sendSignNotification`

### 3.4 `/returns` 退貨

- 建立/流轉/結案；回寄單號紀錄
- Server Actions：`createReturnRequest`、`markReturned`

### 3.5 `/me` 我的包裹（Resident）

- 未簽收/已簽收/退貨紀錄、一次性簽收連結入口
- 綁定渠道：Email/LINE（OAuth/綁定流程）
- Server Actions：`bindEmail`、`bindLine`、`unbindNotification`

### 3.6 `/admin` 管理（Admin）

- Unit/Resident 管理（新增、停用、搬遷/合併）
- 通知設定、權限與審計、資料匯出/匯入（CSV）
- Server Actions：`upsertUnit`、`upsertResident`、`importResidentsCsv`、`updateNotificationSettings`

- [ ] 所有寫入皆 Server Actions；Zod 於 Client/Server 雙驗證
- [ ] UI 狀態（篩選、多選、Dialog）由 **Zustand** 管理

---

## 4) 效能與可擴展性

### 4.1 查詢與索引（PostgreSQL 建議）

- 主要索引：
  - `Parcel(unitId, arrivedAt DESC)`（今日清單）
  - `Parcel(status, arrivedAt DESC)`（狀態流轉）
  - `Parcel(trackingNumbers)`（`ARRAY` 使用 GIN）
  - `Resident(unitId, surname, phoneLast4)`（模糊歸戶）
  - `ParcelEvent(parcelId, createdAt)`（事件流）
- 分頁：**游標分頁**（`arrivedAt DESC, id DESC`），避免 offset 深頁成本
- 統計：使用輕量彙總/物化檢視或專用聚合表（見 §6）

### 4.2 I/O 與渲染

- 首屏：RSC 以 **流式**回傳分段（suspense 邊界）
- `/today`：伺服端篩選與分頁；前端只保留 UI 狀態於 Zustand
- 上傳/掃碼：表單回傳以最小 payload，追蹤碼以增量追加

- [ ] 目標：2k 筆今日清單 200ms 可互動（伺服端快取 + 渲染分塊）
- [ ] 大量通知採 **Queue** 非同步（避免阻塞）

---

## 5) 報表/彙整（技術路線）

- **即時計算**：Prisma 聚合（小量/即時）
- **每日彙總表 `ParcelDailyAgg`**：`date`, `unitId`, `arrivedCount`, `signedCount`, `returnCount`, `medianPickupLatency`
- **重算任務**：`reaggregateDailyStats(dateRange)`，支援資料校正
- **可選外掛**：導出 CSV / 基於 BI 工具連接唯讀資料庫

- [ ] 以 JobQueue 在非尖峰時段重算
- [ ] 報表頁支援條件查詢（棟別/Unit/日期區間）

---

## 6) 安全、審計與合規

- **簽收連結**：一次性短效 Token，行為/裝置/來源記錄
- **審計**：所有 Server Actions 寫 `ParcelEvent` 與行為日誌（操作者、IP、UA、耗時、結果）
- **個資最小化**：未登入或低權限僅顯示「姓氏 + 後四碼」
- **速率限制**：登錄/簽收/通知入口
- **資料保留**：審計與通知紀錄保存週期（可配置）

- [ ] 建立 `ActionGuard`（RSC）統一做身分/授權/租戶隔離檢查
- [ ] 例外分級：`VALIDATION_ERROR | AUTHZ_ERROR | CONFLICT | NOT_FOUND | RETRYABLE`

---

## 7) 表單規範（RHF + Zod；無程式碼）

- 通用：標題/說明/錯誤聚焦/成功提示；行動裝置優先
- **登錄表單（/carrier）**：`unit`（必）、`quantity`、`carrier?`、`trackingNumbers[]?`、`recipientHint?`、`notes?`、`notifyNow?`
- **簽收表單**：簽收者（本人/代領）、驗證方式、備註/回執附件（選）、簽收時間自動
- **退貨表單**：原因（選單+其他）、承運商、回寄單號、備註
- **公告表單**：內容、置頂
- **通知綁定表單**：Email、LINE 授權/綁定

- [ ] Client/Server 共用同一 Zod Schema
- [ ] Schema 版本化（避免前後端不同步）

---

## 8) Server Actions（契約與行為；無程式碼）

- 命名：動詞開頭、回傳 `Result`（`ok | error` + `code` + `message` + `data?`）
- **資料寫入類**
  - `createParcelIntake(payload)`：建立包裹 → **enqueue 通知任務**（非同步）
  - `signParcel({ parcelId | parcelIds[], signer })`：狀態轉 `SIGNED` + 回執通知入列
  - `createReturnRequest(parcelId, reason)`、`markReturned(parcelId)`
  - `upsertUnit(unit)`、`upsertResident(resident)`、`importResidentsCsv(fileMeta)`
  - `upsertAnnouncement(announcement)`、`deleteAnnouncement(id)`
- **通知/策略類**
  - `enqueueArrivalNotifications({ parcelId | dateRange | unitId })`
  - `bindEmail(residentId, email)`、`bindLine(residentId, lineUserId)`、`unbindNotification(endpointId)`
  - `updateNotificationSettings(policy)`
- **報表/維運類**

  - `reaggregateDailyStats(dateRange)`
  - `ackParcelNotification(event)`（Webhook 觸發）
  - `requestReturnFromLine(event)`（Webhook 觸發）

- [ ] **所有 Actions** 落 `ParcelEvent`、寫 `NotificationLog`（若涉及通知）
- [ ] 失敗需具體 `code`（前端 Toast/Retry/UI 回滾依賴）

---

## 9) 頁面與 UI（shadcn/ui + Zustand）

- 元件：Button/Input/Label/Select/Dialog/Sheet/Toast/Table/Badge/Separator
- 表格：TanStack Table（SSR 來源，前端僅呈現）；可複選/批量動作
- 響應式：手機單欄、平板雙欄、桌面三欄卡片
- UI 狀態切片：
  - `uiFilters`：日期/Unit/狀態/承運商
  - `selection`：多選包裹 ID
  - `overlays`：Dialog/Drawer/Toast
- 事件：樂觀更新 + 失敗回滾（由 Server Action 回傳指示）

- [ ] `/today` 表格支援「快速簽收」與「簽收後保持當前分頁」
- [ ] `/carrier` 針對掃碼器輸入優化（自動去空白/去重）

---

## 10) 遷移策略（紙本 → 系統）

- **快速登錄模式**：只輸入「姓氏+後四碼+件數」→ 系統嘗試歸戶；多解時建立 `INTAKE_REVIEW_REQUIRED` 事件並進入待排程審核
- **群組通知並行期**：系統持續推送個別通知，同步生成**群組彙整**訊息，以平滑過渡
- **資料補登**：允許 CSV 導入歷史月報（最少欄位）

- [ ] 建立「模糊匹配規則」與人工修正流程（修正後自動學習/建立 alias）

---

## 11) 成功驗收標準（MVP）

- Courier 在 `/carrier` **3 步**完成登錄（選 Unit → 件數 → 送出）
- Resident 在 `/me` 可瀏覽未簽收並完成簽收（一次性連結/登入任一）
- Staff 在 `/today` 可篩選並**批次簽收**
- 到貨與簽收通知可分別成功送達（Email 或 LINE 至少其一）
- Admin 可發佈首頁公告並置頂
- 負載下（2k 筆/日）首頁與今日清單可互動（200ms 內首屏）

---

## 12) pnpm 專案配置與最佳實踐

### 12.1 pnpm 工作區設定

- **專案根目錄配置**
  - `pnpm-workspace.yaml`：定義工作區範圍（`packages/*`、`apps/*`）
  - `.npmrc`：全域設定（`shamefully-hoist=true`、`strict-peer-dependencies=false`、`auto-install-peers=true`）
  - `package.json`：根專案腳本與依賴管理

- **依賴管理策略**
  - 生產依賴：`pnpm add <package>`（自動加入 `dependencies`）
  - 開發依賴：`pnpm add -D <package>`（自動加入 `devDependencies`）
  - 全域安裝：`pnpm add -g <package>`（CLI 工具）
  - 工作區依賴：`pnpm add <package> --filter <workspace>`

- **腳本配置範例**

  ```json
  {
    "scripts": {
      "dev": "next dev",
      "build": "next build",
      "start": "next start",
      "lint": "next lint",
      "type-check": "tsc --noEmit",
      "db:generate": "prisma generate",
      "db:push": "prisma db push",
      "db:migrate": "prisma migrate dev",
      "db:seed": "tsx prisma/seed.ts",
      "test": "jest",
      "test:watch": "jest --watch",
      "clean": "rm -rf .next node_modules/.cache",
      "fresh": "pnpm clean && pnpm install && pnpm db:generate"
    }
  }
  ```

### 12.2 效能最佳實踐

- **快取與安裝優化**
  - 使用 `pnpm store` 全域快取減少重複下載
  - 設定 `node-linker=hoisted` 提升相容性
  - 定期執行 `pnpm store prune` 清理未使用快取

- **依賴解析策略**
  - 優先使用 `pnpm add` 而非手動編輯 `package.json`
  - 利用 `pnpm audit` 檢查安全漏洞
  - 使用 `pnpm outdated` 檢查過期套件

- **CI/CD 整合**
  - 設定 `pnpm install --frozen-lockfile` 確保一致性
  - 使用 `pnpm run` 執行腳本而非直接執行二進制檔
  - 快取 `~/.pnpm-store` 目錄以加速建置

---

## 13) TODO（Cursor 專案導引；無程式碼）

### 13.1 初始化與骨架

- [ ] 建立 Next.js（App Router, TS）與基礎目錄：`app/(public|ops|user|admin)`, `server/actions`, `server/queries`, `stores`, `schemas`, `components/ui`, `emails`
- [ ] 初始化 pnpm 專案：`pnpm init`、設定 `.npmrc`（`shamefully-hoist=true`、`strict-peer-dependencies=false`）
- [ ] 安裝核心依賴：`pnpm add next@latest react@latest react-dom@latest typescript@latest @types/node@latest @types/react@latest @types/react-dom@latest`
- [ ] 安裝表單與驗證：`pnpm add react-hook-form@latest @hookform/resolvers@latest zod@latest`
- [ ] 安裝狀態管理：`pnpm add zustand@latest`
- [ ] 安裝 UI 框架：`pnpm add @radix-ui/react-*`、`pnpm add class-variance-authority@latest clsx@latest tailwind-merge@latest lucide-react@latest`
- [ ] 安裝資料庫：`pnpm add prisma@latest @prisma/client@latest`
- [ ] 安裝通知服務：`pnpm add @line/bot-sdk@latest nodemailer@latest @types/nodemailer@latest`
- [ ] 建立 shadcn 主題/字體與基本樣式指南（zh-TW 可讀性）

### 13.2 資料模型與遷移

- [ ] 建立資料表：`Unit`, `Resident`, `Parcel`, `ParcelEvent`, `Return`, `Announcement`, `NotificationEndpoint`, `ResidentPreference`, `NotificationLog`, `WebhookEvent`, `JobQueue`, `ParcelDailyAgg`
- [ ] 設置索引：`Parcel(unitId, arrivedAt DESC)`, `Parcel(status, arrivedAt DESC)`, `Parcel(trackingNumbers GIN)`, `Resident(unitId,surname,phoneLast4)`, `ParcelEvent(parcelId, createdAt)`
- [ ] 讓 `Parcel.residentId` 可空；所有新件必填 `unitId`
- [ ] 種子資料：Unit/Resident 基本清單 + 範例公告

### 13.3 驗證與表單

- [ ] Zod Schemas：`ParcelIntakeSchema`、`SignSchema`、`ReturnSchema`、`AnnouncementSchema`、`NotificationBindingSchema`、`NotificationPolicySchema`
- [ ] RHF 表單容器與錯誤/成功訊息一致化

### 13.4 Server Actions（寫入與策略）

- [ ] `createParcelIntake`（排隊通知；寫 `ParcelEvent(ARRIVED)`）
- [ ] `enqueueArrivalNotifications`（可單筆/批次，具去重與節流）
- [ ] `signParcel`（單/多筆；寫 `SIGNED` 事件；回執入列）
- [ ] `createReturnRequest` / `markReturned`（寫 `RETURN_*` 事件）
- [ ] `upsertUnit` / `upsertResident` / `importResidentsCsv`
- [ ] `upsertAnnouncement` / `deleteAnnouncement`
- [ ] `bindEmail` / `bindLine` / `unbindNotification`
- [ ] `reaggregateDailyStats`（物化/彙總）

### 13.5 通知與 Webhook

- [ ] LINE Messaging：建立 Channel、Webhook 端點、使用者綁定流程
- [ ] LINE Notify：個人/群組 Access Token 管理（備援或彙整）
- [ ] SMTP：寄件組態、回執模板（HTML/純文字）
- [ ] Webhook Actions：`ackParcelNotification`、`requestReturnFromLine`、`openSignLink`
- [ ] 一次性簽收連結：短效 Token 與作廢策略
- [ ] `NotificationLog` 與告警（失敗率門檻）

### 13.6 `/`、`/carrier`、`/today`、`/returns`、`/me`、`/admin`

- [ ] `/` 公告 + 今日概況卡片（RSC 流式）
- [ ] `/carrier` 快速登錄（Unit 搜尋、掃碼友善）
- [ ] `/today` 伺服端分頁/篩選/排序 + 多選簽收
- [ ] `/returns` 退貨建立、列表與結案
- [ ] `/me` 個人包裹、通知綁定、一次性簽收入口
- [ ] `/admin` Unit/Resident 管理、通知策略、CSV 匯入/匯出

### 13.7 效能/可觀測性/安全

- [ ] 游標分頁（`arrivedAt, id`）與查詢計畫驗證
- [ ] 事件與行為審計；Action 耗時/錯誤碼統計
- [ ] 速率限制與 CSRF/Origin 檢查（Server Actions）
- [ ] 備援：每日快照/匯出流程（唯讀副本）

### 13.8 報表/彙整

- [ ] 建 `ParcelDailyAgg`；排程重算任務
- [ ] 報表頁：分棟/Unit/日期區間；CSV 導出
- [ ] KPI：到貨 → 簽收中位時延、退貨率、通知送達/互動率

### 13.9 遷移與教育訓練

- [ ] 紙本 → 系統對照表（欄位映射與示例）
- [ ] 群組彙整訊息模版（晨/午/晚）
- [ ] SOP：多解歸戶審核/修正與自動學習

---
