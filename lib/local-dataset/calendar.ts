/**
 * Local-only addition: Gregorian date → dataset day key, via the release's calendar index.
 * The full index covers 4713 BC–2099 AD; only 1800–2099 is kept in memory and cached to disk.
 */
import { createReadStream, existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import readline from 'node:readline';
import { ensureAsset } from './download';
import { DATA_DIR, zstdDecompressStream } from './paths';

export interface CalendarRow {
  /** Day key `jz-lunarMonth-lunarDay`, e.g. `01-05-17` */
  k: string;
  /** Index 0–59 of the year in the sixty-year cycle */
  jz: number;
  lm: number;
  ld: number;
  leap: number;
}

const INDEX_FILE = 'solar-to-universal-bc4713-ad2099.jsonl.zst';
const CACHE_FILE = path.join(DATA_DIR, 'calendar-1800-2099.json');

const g = globalThis as { __localCalendar?: Promise<Map<string, CalendarRow>> };

async function build(): Promise<Map<string, CalendarRow>> {
  if (existsSync(CACHE_FILE)) {
    const obj = JSON.parse(await readFile(CACHE_FILE, 'utf8')) as Record<string, CalendarRow>;
    return new Map(Object.entries(obj));
  }
  const src = await ensureAsset(INDEX_FILE);
  const rl = readline.createInterface({
    input: createReadStream(src).pipe(zstdDecompressStream()),
    crlfDelay: Infinity,
  });
  const map = new Map<string, CalendarRow>();
  for await (const line of rl) {
    // Lines look like {"s":"1985-07-04","era":"AD1985","jz":1,"lm":5,"ld":17,"leap":0,"k":"01-05-17"}
    if (!line.startsWith('{"s":"1') && !line.startsWith('{"s":"2')) continue;
    const row = JSON.parse(line) as CalendarRow & { s: string };
    const year = Number(row.s.slice(0, 4));
    if (year < 1800) continue;
    map.set(row.s, { k: row.k, jz: row.jz, lm: row.lm, ld: row.ld, leap: row.leap });
  }
  await writeFile(CACHE_FILE, JSON.stringify(Object.fromEntries(map)));
  return map;
}

export async function lookupDay(year: number, month: number, day: number): Promise<CalendarRow | null> {
  if (!g.__localCalendar) {
    g.__localCalendar = build().catch(e => {
      g.__localCalendar = undefined;
      throw e;
    });
  }
  const s = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  return (await g.__localCalendar).get(s) ?? null;
}
