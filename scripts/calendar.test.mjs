import assert from "node:assert/strict";
import { test } from "node:test";
import {
  describeChange,
  parseCsv,
  pickFiles,
  readEntries,
  render,
  toEntries,
} from "./calendar.mjs";

const HEADER = ["西元日期", "星期", "是否放假", "備註"];

// 一整年：週末放假，其餘上班，再套用指定的例外。
function rows(year, changes = {}) {
  const days = [HEADER];
  for (
    const day = new Date(Date.UTC(year, 0, 1));
    day.getUTCFullYear() === year;
    day.setUTCDate(day.getUTCDate() + 1)
  ) {
    const date = day.toISOString().slice(0, 10).replaceAll("-", "");
    const [off, note] = changes[date] ?? [day.getUTCDay() % 6 ? "0" : "2", ""];
    days.push([date, "", off, note]);
  }
  return days;
}

test("CSV 的引號內可以有逗號", () => {
  assert.deepEqual(parseCsv('a,"b,""c""",\r\n\r\n1,2,3\n'), [
    ["a", 'b,"c"', ""],
    ["1", "2", "3"],
  ]);
});

test("同一年取修訂版，不取 Google 行事曆專用檔", () => {
  const file = (resourceDescription, url) => ({
    resourceFormat: "CSV",
    resourceDescription,
    resourceDownloadUrl: url,
  });
  const picked = pickFiles([
    file("114年辦公日曆表(1141020更新)", "revised"),
    file("114年辦公日曆表", "original"),
    file("114年辦公日曆表_Google行事曆專用", "google"),
    file("115年辦公日曆表", "next"),
  ]);
  assert.deepEqual(
    picked.map(({ year, url }) => [year, url]),
    [
      [2025, "revised"],
      [2026, "next"],
    ],
  );
});

test("只留下例外與有備註的日子", () => {
  const entries = toEntries(
    2025,
    rows(2025, {
      20250101: ["2", "開國紀念日"],
      20250208: ["0", "補行上班"],
    }),
  );
  assert.deepEqual(entries, [
    ["01-01", false, "開國紀念日"],
    ["02-08", true, "補行上班"],
  ]);
});

test("缺日、怪值或欄位改變就失敗", () => {
  assert.throws(() => toEntries(2025, rows(2025).slice(0, -1)), /只有 364 天/);
  assert.throws(() => toEntries(2025, rows(2025).toSpliced(5, 1)), /不連續/);
  assert.throws(
    () => toEntries(2025, rows(2025, { 20250303: ["1", ""] })),
    /是否放假/,
  );
  assert.throws(
    () => toEntries(2025, [["日期"], ...rows(2025).slice(1)]),
    /欄位改了/,
  );
});

const y2025 = [2025, [["01-01", false, "開國紀念日"]]];
const y2026 = [2026, [["01-01", false, "開國紀念日"]]];

test("產生的資料讀得回來", () => {
  assert.deepEqual(
    [...readEntries(render([y2025]))],
    [["2025-01-01", "放假 開國紀念日"]],
  );
});

test("修訂是 fix，新增年度是 feat", () => {
  const revised = [2025, [...y2025[1], ["09-29", false, "補假"]]];
  const fix = describeChange(render([y2025]), render([revised]), "2026-01-02");
  assert.match(fix, /^fix\(data\): 更新辦公日曆\n/);
  assert.match(fix, /2025-09-29：一般日 → 放假 補假/);
  assert.match(fix, /2026-01-02 讀取：https:\/\/data\.gov\.tw\/dataset\/14718/);

  const feat = describeChange(render([y2025]), render([y2025, y2026]), "x");
  assert.match(feat, /^feat\(data\): 新增 2026 年辦公日曆\n/);
});

test("資料集少了已收錄的年度就失敗", () => {
  assert.throws(
    () => describeChange(render([y2025, y2026]), render([y2026]), "x"),
    /少了已收錄的年度：2025/,
  );
});
