/**
 * @packageDocumentation
 * 臺灣政府行政機關辦公日曆。日期一律是 `YYYY-MM-DD` 字串，不受時區影響。
 */
import { years } from "./data.js";

/** 某一天的上班情形。 */
export type Day = {
  /** YYYY-MM-DD。 */
  readonly date: string;
  readonly isWorkday: boolean;
  /** 辦公日曆表的備註，例如假日名稱、「補假」、「補行上班」。 */
  readonly note?: string;
};

const DAY = 86_400_000;
const covered = Object.keys(years).map(Number);

/** 收錄範圍的第一天。 */
export const firstDay: string = `${Math.min(...covered)}-01-01`;
/** 收錄範圍的最後一天。超出範圍的查詢會丟出 `RangeError`，不會用週末猜測。 */
export const lastDay: string = `${Math.max(...covered)}-12-31`;

function format(time: number): string {
  return new Date(time).toISOString().slice(0, 10);
}

function parse(date: string): number {
  const time = Date.parse(date);
  // 只接受 YYYY-MM-DD，且日期必須存在（2025-02-30 會被 Date 進位成三月）。
  if (Number.isNaN(time) || format(time) !== date) {
    throw new RangeError(`不是有效的 YYYY-MM-DD 日期：${date}`);
  }
  return time;
}

function dayAt(time: number): Day {
  const date = format(time);
  const entries = years[date.slice(0, 4)];
  if (!entries) {
    throw new RangeError(
      `沒有 ${date} 的辦公日曆，收錄範圍是 ${firstDay} 至 ${lastDay}`,
    );
  }
  const entry = entries.find(([monthDay]) => monthDay === date.slice(5));
  const weekend = new Date(time).getUTCDay() % 6 === 0;
  const isWorkday = entry ? entry[1] : !weekend;
  return entry?.[2] ? { date, isWorkday, note: entry[2] } : { date, isWorkday };
}

/** 查某一天。 */
export function getDay(date: string): Day {
  return dayAt(parse(date));
}

/** 這一天要不要上班。 */
export function isWorkday(date: string): boolean {
  return getDay(date).isWorkday;
}

/** `from` 到 `to`（含頭尾）的每一天。 */
export function getDays(from: string, to: string): Day[] {
  const start = parse(from);
  const end = parse(to);
  if (start > end) throw new RangeError(`起日 ${from} 晚於迄日 ${to}`);
  const days: Day[] = [];
  for (let time = start; time <= end; time += DAY) days.push(dayAt(time));
  return days;
}

/** `from` 到 `to`（含頭尾）有幾個工作日。 */
export function countWorkdays(from: string, to: string): number {
  return getDays(from, to).filter((day) => day.isWorkday).length;
}

/**
 * `date` 之後的第 `count` 個工作日，`date` 本身不算。`count` 為負數時往前推，為 0 時回傳
 * `date`（即使它是假日）。
 */
export function addWorkdays(date: string, count: number): string {
  if (!Number.isInteger(count)) {
    throw new RangeError(`工作日數必須是整數：${count}`);
  }
  let time = parse(date);
  dayAt(time);
  const step = Math.sign(count) * DAY;
  for (let left = Math.abs(count); left > 0;) {
    time += step;
    if (dayAt(time).isWorkday) left--;
  }
  return format(time);
}

/** `date` 是工作日就回傳它，否則回傳下一個工作日。用於期限遇假日順延。 */
export function onOrNextWorkday(date: string): string {
  let time = parse(date);
  while (!dayAt(time).isWorkday) time += DAY;
  return format(time);
}
