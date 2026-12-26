# Taiwan Calendar

臺灣政府行政機關辦公日曆：查某天是否上班、計算工作日、期限遇假日順延。沒有執行期相依套件，伺服器與瀏覽器都能使用。

[![CI](https://github.com/imgarylai/taiwan-calendar/actions/workflows/test.yml/badge.svg)](https://github.com/imgarylai/taiwan-calendar/actions/workflows/test.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

收錄 2017 年至 2027 年。每週自動比對一次官方資料集，有新年度或修訂就更新並發版。

## 安裝

```bash
npm install taiwan-calendar
```

## 使用方式

日期一律是 `YYYY-MM-DD` 字串，不受時區影響。

```ts
import {
  addWorkdays,
  countWorkdays,
  getDay,
  isWorkday,
  onOrNextWorkday,
} from "taiwan-calendar";

isWorkday("2026-05-01"); // false
getDay("2025-09-29"); // { date: "2025-09-29", isWorkday: false, note: "補假" }
addWorkdays("2026-02-13", 1); // "2026-02-23"，跨過春節
onOrNextWorkday("2026-10-10"); // "2026-10-12"
countWorkdays("2025-01-01", "2025-12-31"); // 247
```

| 函式                       | 回傳                                                 |
| -------------------------- | ---------------------------------------------------- |
| `getDay(date)`             | `{ date, isWorkday, note? }`                         |
| `isWorkday(date)`          | 這一天要不要上班                                     |
| `getDays(from, to)`        | 期間內的每一天（含頭尾）                             |
| `countWorkdays(from, to)`  | 期間內的工作日數（含頭尾）                           |
| `addWorkdays(date, count)` | 往後第 `count` 個工作日，`date` 本身不算；負數往前推 |
| `onOrNextWorkday(date)`    | `date` 是工作日就回傳它，否則回傳下一個工作日        |
| `firstDay`、`lastDay`      | 收錄範圍                                             |

要取得「臺灣的今天」：

```ts
new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Taipei" }).format(
  new Date(),
);
```

## 使用前請注意

- **這是政府行政機關的辦公日曆。** 民間公司依《勞動基準法》與勞資約定排班，可能不同。例如 2025 年以前，5 月 1 日勞動節對公務機關是上班日。
- **不含颱風等天然災害的停止上班。** 那是各縣市政府臨時公告的。
- **計算法律期限時，請自行確認適用的順延規定。** `onOrNextWorkday` 只看這份日曆。
- **超出收錄範圍會丟出 `RangeError`**，不會用週末猜測。政府通常在年中公布下一年度，請保持套件更新。

## 資料來源

行政院人事行政總處[「中華民國政府行政機關辦公日曆表」](https://data.gov.tw/dataset/14718)。同一年有修訂版時採用修訂版。

`src/data.ts` 由 `scripts/update.mjs` 產生，只列和「週一到週五上班、週末放假」不同的日子與有備註的日子。每次更新是一個 git commit，訊息列出改了哪幾天：

```bash
git log -p -- src/data.ts
```

資料有錯請開 [issue](https://github.com/imgarylai/taiwan-calendar/issues)。不要手改 `src/data.ts`，下次更新會被覆蓋。

## 出處標示

再散布本套件的資料，或以資料製作衍生物時，請保留下列聲明：

```text
行政院人事行政總處 2026 中華民國政府行政機關辦公日曆表

此開放資料依政府資料開放授權條款 (Open Government Data License) 進行公眾釋出，使用者於遵守本條款各項規定之前提下，得利用之。
政府資料開放授權條款：https://data.gov.tw/license
```

## 授權

程式碼採 [MIT License](LICENSE)。
