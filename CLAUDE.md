# taiwan-calendar

臺灣政府行政機關辦公日曆的資料與查詢函式。沒有執行期相依套件，伺服器與瀏覽器都能用。使用者是臺灣人：文件、註解、測試名稱與 commit 訊息用繁體中文，程式識別字用英文。

## 指令

pnpm，Node 22 以上。

```bash
pnpm install
pnpm run lint
pnpm run type-check
pnpm test              # jest，接著 node --test 測更新腳本
pnpm run build
pnpm run update-data   # 下載資料集，重寫 src/data.ts
```

## 結構

- `src/data.ts`：產生的資料，只列例外與有備註的日子。
- `src/index.ts`：公開 API。
- `scripts/calendar.mjs`：CSV 轉資料檔的純函式；`scripts/update.mjs` 負責下載與寫檔。
- `.github/workflows/update.yml`：每週更新資料並呼叫發版。

## 規則

- `src/data.ts` 不手改。資料有誤先查官方資料集，要改的是腳本或回報給提供機關。
- 日期一律用 `YYYY-MM-DD` 字串，公開 API 不收 `Date`。
- 收錄範圍外丟出錯誤，不猜測。
- 更新腳本遇到缺日、欄位改變或少了年度就失敗，寧可不更新。
- 測試只斷言已經過去的日子，資料集修訂未來年度時不必改測試。
- commit 採用 Conventional Commits：類型用英文，說明用繁體中文。
- 合併到 `main` 後由 semantic-release 自動發佈。不手動改 `version` 或 `CHANGELOG.md`，repo 裡不放 npm token。
