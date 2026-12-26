// 下載最新的辦公日曆，重寫 src/data.ts。有參數時，把 commit 訊息寫到那個檔案。
import { readFile, writeFile } from "node:fs/promises";
import { TextDecoder } from "node:util";
import {
  describeChange,
  parseCsv,
  pickFiles,
  render,
  toEntries,
} from "./calendar.mjs";

const DATASET = "https://data.gov.tw/api/v2/rest/dataset/14718";
const target = new URL("../src/data.ts", import.meta.url);

async function download(url) {
  const response = await fetch(url, {
    signal: globalThis.AbortSignal.timeout(60_000),
  });
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  return new Uint8Array(await response.arrayBuffer());
}

// 多數年度是 UTF-8，也出現過 Big5。
function decode(bytes) {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("big5", { fatal: true }).decode(bytes);
  }
}

const dataset = JSON.parse(decode(await download(DATASET))).result;
const years = [];
for (const { year, name, url } of pickFiles(dataset.distribution)) {
  years.push([year, toEntries(year, parseCsv(decode(await download(url))))]);
  console.log(`${year} ← ${name}`);
}
if (years.length === 0) throw new Error("資料集裡沒有任何年度");
years.forEach(([year], i) => {
  if (year !== years[0][0] + i) throw new Error(`年度不連續：缺 ${year - 1}`);
});

const before = await readFile(target, "utf8").catch(() => "");
const after = render(years);
const readOn = new Date().toISOString().slice(0, 10);
const message = describeChange(before, after, readOn);
await writeFile(target, after);
if (process.argv[2]) await writeFile(process.argv[2], message);
