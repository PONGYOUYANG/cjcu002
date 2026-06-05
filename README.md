# 學習紀錄系統

這是一個前後端分離的登入專案：

- `frontend/`：Vite + Firebase Web Auth
- `backend/`：Node.js + Express + Firebase Admin SDK
- 資料庫：Cloud Firestore
- 登入：Firebase Authentication Email/Password
- 資料隔離：每個使用者的紀錄存在 `users/{uid}/learningRecords/{recordId}`

## 架構重點

前端不直接寫 Firestore。使用者在前端登入 Firebase Auth 後，前端取得 ID Token，呼叫 Express API 時放進 `Authorization: Bearer <token>`。後端用 Firebase Admin SDK 驗證 Token，確認使用者身份後才對 Firestore 做 CRUD。

這樣做的好處是：

1. 後端可以集中處理權限、資料驗證和商業邏輯。
2. Firestore 可以設定成前端完全不可直接讀寫。
3. 之後比較容易部署到 Vercel、Netlify、Render、Railway 或其他平台。

## Firebase 前置設定

1. 到 Firebase Console 建立專案。
2. 啟用 Authentication。
3. 在 Sign-in method 裡啟用 Email/Password。
4. 建立 Cloud Firestore Database。
5. 建立 Web App，複製 Firebase config 給前端 `.env`。
6. 到 Project settings → Service accounts → Generate new private key，下載 service account JSON 給後端使用。

## 本地啟動

### 1. 啟動後端

```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

後端預設跑在：

```text
http://localhost:3000
```

本地最簡單的 Firebase Admin 設定方式：

```text
backend/serviceAccountKey.json
```

把 Firebase 下載的 service account JSON 改名成 `serviceAccountKey.json`，放進 `backend/`。

注意：這個檔案不能上傳 GitHub。

### 2. 啟動前端

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

前端預設跑在：

```text
http://localhost:5173
```

## 前端 `.env` 範例

```env
VITE_API_BASE_URL=http://localhost:3000/api

VITE_FIREBASE_API_KEY=your_web_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project_id.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project_id.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

## 後端 `.env` 範例

```env
PORT=3000
FRONTEND_ORIGIN=http://localhost:5173
```

部署時建議不要放 `serviceAccountKey.json`，改用環境變數：

```env
FIREBASE_SERVICE_ACCOUNT_JSON={"type":"service_account","project_id":"..."}
```

也可以把 JSON 做 base64 後放：

```env
FIREBASE_SERVICE_ACCOUNT_BASE64=base64_encoded_json
```

## API 路由

所有 `/api/*` 路由都需要登入 Token。

| Method | Path | 功能 |
|---|---|---|
| GET | `/api/health` | 健康檢查，不需登入 |
| GET | `/api/me` | 取得目前登入者 |
| GET | `/api/records` | 取得自己的學習紀錄 |
| POST | `/api/records` | 新增學習紀錄 |
| PUT | `/api/records/:id` | 更新學習紀錄 |
| DELETE | `/api/records/:id` | 刪除學習紀錄 |

新增紀錄範例：

```json
{
  "title": "學 Express middleware",
  "content": "今天理解了 middleware 是請求進入 route 前的處理層。",
  "category": "Backend",
  "date": "2026-06-05",
  "durationMinutes": 60,
  "tags": "Node.js, Express, Firebase"
}
```

## 建議的 Firestore Rules

因為這個專案是透過後端 Admin SDK 讀寫資料，所以前端不需要直接操作 Firestore。可以把 Firestore 規則鎖住：

```js
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

專案根目錄也有附上 `firestore.rules`。

## 部署思路

前端和後端分開部署：

- 前端：Vercel / Netlify / Firebase Hosting
- 後端：Render / Railway / Fly.io / Google Cloud Run
- 資料庫：Firebase Firestore
- 登入：Firebase Authentication

部署後要改兩個環境變數：

1. 前端 `VITE_API_BASE_URL` 改成後端正式網址，例如 `https://your-api.example.com/api`。
2. 後端 `FRONTEND_ORIGIN` 改成前端正式網址，例如 `https://your-frontend.example.com`。
