// 把辦公日曆資料集的 CSV 轉成 src/data.ts。這裡只有純函式，下載與寫檔在 update.mjs。

/** 解析 CSV：欄位可以用雙引號包住，引號內的逗號不分欄。 */
export function parseCsv(text) {
  return text
    .split(/\r?\n/)
    .filter((line) => line.trim() !== "")
    .map((line) =>
      [...line.matchAll(/(?:^|,)("(?:[^"]|"")*"|[^,]*)/g)].map(([, cell]) =>
        cell.startsWith('"')
          ? cell.slice(1, -1).replaceAll('""', '"')
          : cell.trim(),
      ),
    );
}

/**
 * 每一年取一個檔案。資料集同一年可能有多個版本（年中修訂），以說明裡的更新日期較新者為準，
 * 沒有日期時取清單中較後面的。Google 行事曆專用檔不用。
 */
export function pickFiles(distribution) {
  const picked = new Map();
  distribution.forEach((file, index) => {
    const name = file.resourceDescription ?? "";
    const year = /^(\d{3})年/.exec(name)?.[1];
    if (file.resourceFormat !== "CSV" || !year || name.includes("Google")) {
      return;
    }
    const stamp = /(\d{7})更新/.exec(name)?.[1] ?? "";
    const rank = `${stamp.padStart(7, "0")}-${String(index).padStart(4, "0")}`;
    if (!picked.has(year) || picked.get(year).rank < rank) {
      const url = file.resourceDownloadUrl ?? file.resourceDownloadURL;
      picked.set(year, { rank, name, url });
    }
  });
  return [...picked]
    .sort(([a], [b]) => a - b)
    .map(([year, { name, url }]) => ({ year: Number(year) + 1911, name, url }));
}

/**
 * 一年的 CSV 轉成例外清單：和「週一到週五上班、週末放假」不同的日子，以及有備註的日子。
 * 整年缺一天、多一天或出現不認得的值就丟出錯誤，寧可不更新。
 */
export function toEntries(year, rows) {
  const [header, ...days] = rows;
  if (header?.join() !== "西元日期,星期,是否放假,備註") {
    throw new Error(`${year}：欄位改了：${header}`);
  }
  const expected = new Date(Date.UTC(year, 0, 1));
  const entries = [];
  for (const [date, , off, note = ""] of days) {
    if (date !== expected.toISOString().slice(0, 10).replaceAll("-", "")) {
      throw new Error(`${year}：日期不連續，在 ${date}`);
    }
    if (off !== "0" && off !== "2") {
      throw new Error(`${year}：${date} 的「是否放假」是 ${off}`);
    }
    const weekend = expected.getUTCDay() % 6 === 0;
    const isWorkday = off === "0";
    if (isWorkday === weekend || note !== "") {
      entries.push([`${date.slice(4, 6)}-${date.slice(6)}`, isWorkday, note]);
    }
    expected.setUTCDate(expected.getUTCDate() + 1);
  }
  if (expected.getUTCFullYear() !== year + 1 || expected.getUTCMonth() !== 0) {
    throw new Error(`${year}：只有 ${days.length} 天`);
  }
  return entries;
}

/** 產生 src/data.ts 的內容。`years` 是 [西元年, 例外清單] 的陣列。 */
export function render(years) {
  const body = years
    .map(([year, entries]) => {
      const lines = entries
        .map(
          (entry) => `    [${entry.map((v) => JSON.stringify(v)).join(", ")}],`,
        )
        .join("\n");
      return `  "${year}": [\n${lines}\n  ],`;
    })
    .join("\n");
  return `// 由 scripts/update.mjs 產生，不要手動修改。
// 來源：行政院人事行政總處「中華民國政府行政機關辦公日曆表」https://data.gov.tw/dataset/14718
//
// 只列和「週一到週五上班、週末放假」不同的日子，以及有備註的日子。

export type Entry = readonly [date: string, isWorkday: boolean, note: string];

export const years: Readonly<Record<string, readonly Entry[]>> = {
${body}
};
`;
}

/** 讀回 data.ts 裡的每一筆，用來說明這次改了什麼。格式可能經過 prettier 換行。 */
export function readEntries(source) {
  const found = new Map();
  for (const [, year, block] of source.matchAll(
    /^ {2}"?(\d{4})"?: \[([\s\S]*?)^ {2}\],/gm,
  )) {
    for (const [, date, isWorkday, note] of block.matchAll(
      /\[\s*"(\d\d-\d\d)",\s*(true|false),\s*"([^"]*)",?\s*\]/g,
    )) {
      found.set(
        `${year}-${date}`,
        `${isWorkday === "true" ? "上班" : "放假"} ${note}`,
      );
    }
  }
  return found;
}

/** 依新舊內容寫 commit 訊息：新增年度是 feat（發次版本），修訂是 fix（發修訂版）。 */
export function describeChange(before, after, readOn) {
  const old = readEntries(before);
  const now = readEntries(after);
  const oldYears = new Set([...old.keys()].map((date) => date.slice(0, 4)));
  const nowYears = new Set([...now.keys()].map((date) => date.slice(0, 4)));
  const lost = [...oldYears].filter((year) => !nowYears.has(year));
  if (lost.length > 0) {
    throw new Error(`資料集少了已收錄的年度：${lost.join("、")}`);
  }
  const added = [...nowYears].filter((year) => !oldYears.has(year));
  const changed = [...new Set([...old.keys(), ...now.keys()])]
    .filter((date) => old.get(date) !== now.get(date))
    .filter((date) => !added.includes(date.slice(0, 4)))
    .sort()
    .map(
      (date) =>
        `${date}：${old.get(date) ?? "一般日"} → ${now.get(date) ?? "一般日"}`,
    );
  const subject =
    added.length > 0
      ? `feat(data): 新增 ${added.join("、")} 年辦公日曆`
      : "fix(data): 更新辦公日曆";
  const source = `${readOn} 讀取：https://data.gov.tw/dataset/14718`;
  return (
    [subject, source, changed.join("\n")].filter(Boolean).join("\n\n") + "\n"
  );
}
