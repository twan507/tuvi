/**
 * Local-only addition: picks pre-written readings from a dataset record for a question
 * coming from the chart page (topic buttons, palace clicks, Four Transformations, free text).
 */
import type { ZiweiChart } from '@/lib/ziwei/types';

export const TOPICS = [
  'overview', 'personality', 'love', 'career', 'wealth', 'health',
  'family', 'children', 'move', 'friends', 'home', 'spirit', 'parents',
] as const;
export type Topic = (typeof TOPICS)[number];
type Readings = Record<Topic, string>;

export interface ChartRecord {
  k: string;
  jzName: string;
  lm: number;
  ld: number;
  wxj: string;
  mingBranch: number;
  ms: string | null;
  natal: Readings;
  daxian: { step: number; age: [number, number]; palace: string; c: Readings }[];
  liunian: { age: number; palace: string; c: Readings }[];
}

/** Hidden prompts sent by InsightPanel's topic buttons. */
const BUTTON_PROMPTS: [string, Topic][] = [
  ['请生成命格总览', 'overview'],
  ['请深度分析感情', 'love'],
  ['请深度分析事业', 'career'],
  ['请深度分析财运', 'wealth'],
  ['请分析健康', 'health'],
  ['请深度解析性格', 'personality'],
];

const PALACE_TOPIC: Record<string, Topic> = {
  命宫: 'overview', 兄弟: 'family', 夫妻: 'love', 子女: 'children',
  财帛: 'wealth', 疾厄: 'health', 迁移: 'move', 交友: 'friends', 仆役: 'friends',
  官禄: 'career', 田宅: 'home', 福德: 'spirit', 父母: 'parents',
};

/** Keywords for free-text questions (Chinese and Vietnamese). */
const KEYWORDS: [RegExp, Topic][] = [
  [/感情|婚|恋|配偶|夫妻|tình cảm|tình duyên|hôn nhân|vợ|chồng|người yêu/i, 'love'],
  [/事业|工作|职业|换工作|官禄|sự nghiệp|công việc|nghề/i, 'career'],
  [/财|钱|收入|投资|tài lộc|tiền|thu nhập|đầu tư/i, 'wealth'],
  [/健康|疾|病|身体|sức khỏe|sức khoẻ|bệnh/i, 'health'],
  [/性格|个性|脾气|tính cách|tính nết/i, 'personality'],
  [/子女|孩子|小孩|con cái|con\b/i, 'children'],
  [/父母|父亲|母亲|cha mẹ|bố mẹ/i, 'parents'],
  [/兄弟|姐妹|手足|anh em|chị em/i, 'family'],
  [/朋友|人际|贵人|交友|bạn bè|quan hệ/i, 'friends'],
  [/房|田宅|买房|nhà cửa|nhà đất|mua nhà/i, 'home'],
  [/出国|搬家|迁移|外出|xuất ngoại|chuyển nhà|đi xa/i, 'move'],
  [/福德|精神|心态|tinh thần|phúc đức/i, 'spirit'],
];

type Scope = { kind: 'natal' } | { kind: 'daxian' } | { kind: 'liunian'; age: number };

function plan(question: string, chart: ZiweiChart): { topic: Topic; scopes: Scope[] } {
  const q = question.trim();
  const now = chart.currentAge;
  const all: Scope[] = [{ kind: 'natal' }, { kind: 'daxian' }, { kind: 'liunian', age: now }];

  for (const [prefix, topic] of BUTTON_PROMPTS) {
    if (q.startsWith(prefix)) return { topic, scopes: all };
  }
  const palace = q.match(/^请重点分析【(.+?)宫?】/);
  if (palace) {
    const name = palace[1].replace(/宫$/, '');
    return { topic: PALACE_TOPIC[name] ?? 'overview', scopes: all };
  }
  const sihua = q.match(/^请分析【(大限|流年)/);
  if (sihua) {
    return { topic: 'overview', scopes: [sihua[1] === '大限' ? { kind: 'daxian' } : { kind: 'liunian', age: now }] };
  }

  const topic = KEYWORDS.find(([re]) => re.test(q))?.[1] ?? 'overview';
  const year = q.match(/(19\d{2}|20\d{2})\s*年|năm\s*(19\d{2}|20\d{2})/i);
  if (year) {
    const y = Number(year[1] ?? year[2]);
    return { topic, scopes: [{ kind: 'liunian', age: y - chart.lunarInfo.lunarYear + 1 }] };
  }
  if (/今年|流年|năm nay/i.test(q)) return { topic, scopes: [{ kind: 'liunian', age: now }] };
  if (/大限|十年|đại hạn|10 năm/i.test(q)) return { topic, scopes: [{ kind: 'daxian' }] };
  return { topic, scopes: all };
}

/** Markdown answer assembled from the dataset, in the panel's **【…】** style. */
export function buildAnswer(rec: ChartRecord, chart: ZiweiChart, question: string): string {
  const { topic, scopes } = plan(question, chart);
  const now = chart.currentAge;
  const parts: string[] = [];

  for (const s of scopes) {
    if (s.kind === 'natal') {
      parts.push(rec.natal[topic]);
    } else if (s.kind === 'daxian') {
      const dx = rec.daxian.find(d => now >= d.age[0] && now <= d.age[1]);
      if (dx) parts.push(`**【大限 · ${dx.age[0]}–${dx.age[1]}岁 · ${dx.palace}】**\n\n${dx.c[topic]}`);
      else if (scopes.length === 1) parts.push(`（${now}岁尚未进入第一个大限，起运于${rec.daxian[0].age[0]}岁。）`);
    } else {
      const ln = rec.liunian.find(l => l.age === s.age);
      const year = chart.lunarInfo.lunarYear + s.age - 1;
      if (ln) parts.push(`**【流年 · ${year}年 · ${s.age}岁 · ${ln.palace}】**\n\n${ln.c[topic]}`);
      else parts.push(`（数据集只含 1–120 岁的流年，${year}年对应 ${s.age} 岁，超出范围。）`);
    }
  }

  if (rec.mingBranch !== chart.mingGongBranch) {
    parts.push('> Lưu ý: cung Mệnh trong bộ dữ liệu khác với lá số đang hiển thị (thường do cách tính tháng nhuận). Nội dung trên theo bộ dữ liệu.');
  }
  return parts.filter(Boolean).join('\n\n———\n\n');
}
