/**
 * Tìm kiếm toàn văn trong 17 tệp ghi chép bài giảng Thiên Kỷ của Nghê Hải Hạ
 * (`research/nishi-video-reading-final/数据/P*.json`) và thư viện `lib/nihai/tianji.ts`.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { TIANJI_EPISODES, TIANJI_QUOTES } from '../nihai/tianji';
import { mapViTermsToZh } from './glossary';

export interface NishiHit {
  source: 'video-note' | 'tianji-quote' | 'tianji-episode';
  episode: string;
  timeRange?: string;
  rating?: string;
  text: string;
  score: number;
}

interface RawNishiItem {
  episode: string;
  timeRange: string;
  rating: string;
  text: string;
}

const g = globalThis as { __tuviNishiNotesIndex?: RawNishiItem[] };

const HAN_TOKEN_RE = /[\u3400-\u9FFF\uF900-\uFAFF]{2,}/g;
const ZIWEI_DOMAIN_BONUS_RE = /紫微|斗数|命宫|夫妻|财帛|官禄|疾厄|福德|田宅|大限|流年|化禄|化权|化科|化忌|四化|三方|太阳|太阴|天机|武曲|天同|廉贞|天府|贪狼|巨门|天相|天梁|七杀|破军/;

function loadNishiVideoNotes(): RawNishiItem[] {
  if (g.__tuviNishiNotesIndex) return g.__tuviNishiNotesIndex;

  const dataDir = path.join(
    process.cwd(),
    'research',
    'nishi-video-reading-final',
    '数据',
  );
  if (!existsSync(dataDir)) {
    g.__tuviNishiNotesIndex = [];
    return [];
  }

  const files = readdirSync(dataDir)
    .filter(f => /^P\d+\.json$/i.test(f))
    .sort();

  const items: RawNishiItem[] = [];
  const seen = new Set<string>();

  for (const file of files) {
    try {
      const raw = JSON.parse(readFileSync(path.join(dataDir, file), 'utf8')) as {
        集?: string;
        块?: Array<{
          起始时间?: string;
          结束时间?: string;
          说法?: Array<{
            起始时间?: string;
            结束时间?: string;
            最终写法?: string;
            定档?: string;
          }>;
        }>;
      };
      const ep = raw.集 || file.replace(/\.json$/i, '');
      for (const block of raw.块 ?? []) {
        for (const stmt of block.说法 ?? []) {
          const text = stmt.最终写法?.trim();
          if (!text || text.length < 4) continue;
          const start = stmt.起始时间 ?? block.起始时间 ?? '';
          const end = stmt.结束时间 ?? block.结束时间 ?? '';
          const timeRange = start && end ? `${start}–${end}` : start || '';
          const dedupKey = `${ep}|${timeRange}|${text}`;
          if (seen.has(dedupKey)) continue;
          seen.add(dedupKey);
          items.push({
            episode: ep,
            timeRange,
            rating: stmt.定档 ?? '',
            text,
          });
        }
      }
    } catch {
      // Skip malformed JSON file gracefully
    }
  }

  g.__tuviNishiNotesIndex = items;
  return items;
}

function buildSearchTerms(query: string, keywords?: string[]): string[] {
  const terms = new Set<string>();

  for (const k of keywords ?? []) {
    const clean = k.trim();
    if (clean.length >= 1) terms.add(clean);
  }

  const hanMatches = query.match(HAN_TOKEN_RE) ?? [];
  for (const m of hanMatches) terms.add(m);

  for (const mapped of mapViTermsToZh(query)) {
    terms.add(mapped);
  }

  if (terms.size === 0 && query.trim().length >= 2) {
    terms.add(query.trim());
  }

  return Array.from(terms).slice(0, 12);
}

export function searchNishiNotes(
  query: string,
  keywords?: string[],
  limit = 8,
): { termsUsed: string[]; hits: NishiHit[] } {
  const cappedLimit = Math.min(Math.max(1, limit), 15);
  const terms = buildSearchTerms(query, keywords);
  if (terms.length === 0) {
    return { termsUsed: [], hits: [] };
  }

  const hits: NishiHit[] = [];

  for (const q of TIANJI_QUOTES) {
    let score = 0;
    for (const t of terms) {
      if (q.text.includes(t) || q.topic.includes(t)) score += 3;
    }
    if (score > 0) {
      hits.push({
        source: 'tianji-quote',
        episode: `Thiên Kỷ (${q.topic})`,
        text: q.text,
        score: score + 2,
      });
    }
  }

  for (const ep of TIANJI_EPISODES) {
    const combined = `${ep.firstHalf} ${ep.highlights.join(' ')}`;
    let score = 0;
    for (const t of terms) {
      if (combined.includes(t)) score += 2;
    }
    if (score > 0) {
      hits.push({
        source: 'tianji-episode',
        episode: `DVD ${ep.dvd}: ${ep.firstHalf}`,
        text: ep.highlights.join('；'),
        score,
      });
    }
  }

  const notes = loadNishiVideoNotes();
  for (const item of notes) {
    let matchedTerms = 0;
    for (const t of terms) {
      if (item.text.includes(t)) matchedTerms += 1;
    }
    if (matchedTerms === 0) continue;

    let score = matchedTerms * 4;
    if (item.rating === '确定') score += 2;
    if (ZIWEI_DOMAIN_BONUS_RE.test(item.text)) score += 2;

    hits.push({
      source: 'video-note',
      episode: item.episode,
      timeRange: item.timeRange || undefined,
      rating: item.rating || undefined,
      text: item.text.length > 420 ? `${item.text.slice(0, 420)}…` : item.text,
      score,
    });
  }

  hits.sort((a, b) => b.score - a.score);
  return {
    termsUsed: terms,
    hits: hits.slice(0, cappedLimit),
  };
}
