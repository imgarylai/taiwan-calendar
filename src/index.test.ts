import { years } from "./data";
import {
  addWorkdays,
  countWorkdays,
  firstDay,
  getDay,
  getDays,
  isWorkday,
  lastDay,
  onOrNextWorkday,
} from "./index";

// 只用已經過去的日子，資料集日後修訂未來年度時，測試不需要跟著改。
describe("查某一天", () => {
  test("平日上班，週末放假", () => {
    expect(getDay("2025-03-05")).toEqual({
      date: "2025-03-05",
      isWorkday: true,
    });
    expect(isWorkday("2025-03-08")).toBe(false);
  });

  test("平日的假日與週末的補班", () => {
    expect(getDay("2025-09-29")).toEqual({
      date: "2025-09-29",
      isWorkday: false,
      note: "補假",
    });
    expect(getDay("2024-02-17")).toEqual({
      date: "2024-02-17",
      isWorkday: true,
      note: "補行上班",
    });
  });

  test("勞動節自 2026 年起才是公務機關的假日", () => {
    expect(isWorkday("2024-05-01")).toBe(true);
    expect(getDay("2026-05-01").note).toBe("勞動節");
    expect(isWorkday("2026-05-01")).toBe(false);
  });
});

describe("計算工作日", () => {
  test("跨過春節往後與往前推", () => {
    expect(addWorkdays("2026-02-13", 1)).toBe("2026-02-23");
    expect(addWorkdays("2026-02-23", -1)).toBe("2026-02-13");
  });

  test("跨年", () => {
    expect(addWorkdays("2025-12-31", 1)).toBe("2026-01-02");
  });

  test("推 0 天回傳原日期，即使是假日", () => {
    expect(addWorkdays("2026-02-17", 0)).toBe("2026-02-17");
  });

  test("期限遇假日順延，工作日不動", () => {
    expect(onOrNextWorkday("2026-10-10")).toBe("2026-10-12");
    expect(onOrNextWorkday("2026-10-08")).toBe("2026-10-08");
  });

  test("一段期間的工作日數含頭尾", () => {
    expect(countWorkdays("2024-01-01", "2024-12-31")).toBe(251);
    expect(countWorkdays("2025-01-01", "2025-12-31")).toBe(247);
    expect(countWorkdays("2025-03-05", "2025-03-05")).toBe(1);
    expect(getDays("2025-03-07", "2025-03-09").map((d) => d.isWorkday)).toEqual(
      [true, false, false],
    );
  });
});

describe("不猜測", () => {
  test.each(["2025-02-30", "2025/01/01", "2025-1-1", "明天"])(
    "拒絕無效日期 %s",
    (date) => {
      expect(() => getDay(date)).toThrow(RangeError);
    },
  );

  test("超出收錄範圍就丟出錯誤", () => {
    expect(() => getDay("2016-12-31")).toThrow(firstDay);
    expect(() => isWorkday("2100-01-04")).toThrow(lastDay);
    expect(() => addWorkdays(lastDay, 1)).toThrow(RangeError);
  });

  test("拒絕小數天數與顛倒的期間", () => {
    expect(() => addWorkdays("2025-03-05", 1.5)).toThrow(RangeError);
    expect(() => countWorkdays("2025-03-06", "2025-03-05")).toThrow(RangeError);
  });
});

test("資料的每一筆都是存在的日期，且依序排列", () => {
  for (const [year, entries] of Object.entries(years)) {
    const dates = entries.map(([monthDay]) => `${year}-${monthDay}`);
    for (const date of dates) expect(getDay(date).date).toBe(date);
    expect(dates).toEqual([...new Set(dates)].sort());
  }
});
