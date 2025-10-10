# 📦 包裹收發系統

這是一個基於 Next.js 的智慧包裹收發管理系統，提供快速登錄、即時通知、便捷簽收等功能。

## 🚀 技術棧

- **Next.js 15** - React 框架 (App Router)
- **TypeScript** - 類型安全
- **MongoDB** - NoSQL 資料庫（免費 512MB）
- **Tailwind CSS** - 樣式框架
- **shadcn/ui** - UI 元件庫
- **Zustand** - 狀態管理
- **React Hook Form** - 表單管理
- **Zod** - 資料驗證
- **pnpm** - 套件管理器

## ✨ 功能特色

- 📦 **快速包裹登錄** - 支援掃碼輸入，快速選擇戶別
- 🔔 **即時通知系統** - 支援 LINE 與 Email 通知
- ✅ **便捷簽收功能** - 批次簽收與個人簽收
- 📊 **統計報表** - 今日概況與退貨統計
- 👥 **多角色管理** - 快遞員、住戶、管理員
- 📱 **響應式設計** - 支援手機、平板、桌面
- 🛡️ **安全簽收** - 一次性簽收連結

## 🏗️ 專案結構

```
src/
├── app/                    # Next.js App Router 頁面
│   ├── admin/             # 管理員頁面
│   ├── ops/               # 營運頁面 (carrier, today, returns)
│   ├── user/              # 使用者頁面 (me)
│   └── public/            # 公開頁面
├── components/            # React 元件
│   ├── ui/               # shadcn/ui 元件
│   └── navigation.tsx    # 導航元件
├── lib/                  # 工具函數
├── schemas/              # Zod 驗證 schema
├── server/               # Server Actions
│   ├── actions/          # 資料操作
│   └── queries/          # 資料查詢
└── stores/               # Zustand 狀態管理
```

## 🚀 快速開始

> **📘 完整設定指南**：請參考 [SETUP_QUICKSTART.md](./SETUP_QUICKSTART.md)

### 1. 安裝依賴

```bash
pnpm install
```

### 2. 設定 MongoDB Atlas

1. 註冊 [MongoDB Atlas](https://www.mongodb.com/cloud/atlas/register)（免費）
2. 建立免費叢集
3. 取得連線字串

詳細步驟：[DATABASE_SETUP.md](./DATABASE_SETUP.md)

### 3. 設定環境變數

```bash
cp .env.example .env.local
# 編輯 .env.local 填入 MongoDB 連線字串
```

### 4. 初始化資料庫

```bash
pnpm run db:seed
```

### 5. 啟動開發伺服器

```bash
pnpm dev
```

### 6. 開啟瀏覽器

訪問 [http://localhost:3000](http://localhost:3000)

## 📋 主要頁面

- **首頁** (`/`) - 系統概覽與功能入口
- **快速登錄** (`/ops/carrier`) - 快遞員登錄包裹
- **今日清單** (`/ops/today`) - 查看與管理今日包裹
- **退貨管理** (`/ops/returns`) - 管理退貨申請
- **我的包裹** (`/user/me`) - 住戶查看個人包裹
- **系統管理** (`/admin`) - 管理員功能

## 🛠️ 開發指令

```bash
# 開發模式
pnpm dev

# 建置專案
pnpm build

# 啟動生產伺服器
pnpm start

# 程式碼檢查
pnpm lint

# 類型檢查
pnpm type-check

# 資料庫操作
pnpm db:generate    # 生成 Prisma 客戶端
pnpm db:push        # 推送 schema 變更
pnpm db:migrate     # 執行資料庫遷移
pnpm db:seed        # 種子資料
```

## 🎯 開發規範

- 使用 TypeScript 進行類型檢查
- 遵循 ESLint 程式碼規範
- 使用 Prettier 格式化程式碼
- 遵循 Git 提交規範
- 優先考慮繁體中文使用體驗
- 注重程式碼的可維護性與可重用性

## 📚 文件

- 📖 [專案規格書](./PROJECT_SPECIFICATION.md) - 完整的系統需求與設計
- 🚀 [快速開始指南](./SETUP_QUICKSTART.md) - 5 分鐘快速設定
- 🗄️ [資料庫設定指南](./DATABASE_SETUP.md) - MongoDB Atlas 詳細設定
- 📊 [資料庫架構文件](./DATABASE_SCHEMA.md) - 完整的資料結構說明
- 🔄 [遷移指南](./MIGRATION.md) - 從 Prisma 遷移到 MongoDB
- ✅ [遷移總結](./DATABASE_MIGRATION_SUMMARY.md) - 已完成的工作總結

## 📝 待辦事項

- [x] ✅ 資料庫架構設計
- [x] ✅ MongoDB 整合與索引優化
- [x] ✅ 包裹 CRUD Server Actions
- [x] ✅ 戶別/住戶管理 Server Actions
- [x] ✅ 查詢函數與統計
- [ ] ⏳ 實作通知系統 (LINE Messaging API, Email SMTP)
- [ ] ⏳ 完成所有頁面 UI
- [ ] ⏳ 加入認證與授權系統
- [ ] ⏳ 實作資料匯入/匯出功能
- [ ] ⏳ 加入單元測試與整合測試

## 🤝 貢獻指南

1. Fork 專案
2. 建立功能分支 (`git checkout -b feature/AmazingFeature`)
3. 提交變更 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 開啟 Pull Request

## 📄 授權

此專案採用 MIT 授權條款。
