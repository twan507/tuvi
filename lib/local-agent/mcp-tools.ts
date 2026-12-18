/**
 * 7 công cụ MCP chỉ đọc (`ServerName: "tuvi"`) cấp cho `agy` ACP.
 */
import { existsSync } from 'node:fs';
import path from 'node:path';
import { searchClassics } from '../classics/index';
import { type ChartRecord, TOPICS, type Topic } from '../local-dataset/answer';
import { lookupDay } from '../local-dataset/calendar';
import { DATA_DIR } from '../local-dataset/paths';
import { getChartLine, hasCachedChart, hasLocalShard } from '../local-dataset/store';
import { BRANCHES, STEMS } from '../ziwei/constants';
import {
  HEMING_METHODOLOGY,
  HEMING_SCORE_CRITERIA,
  MARRIAGE_STARS_BRIEF,
  SIHUA_IN_FUQI_GU,
  STAR_IN_FUQI_GU,
} from '../ziwei/heming-knowledge';
import { detectDingFu } from '../ziwei/patterns-dingfu';
import { detectDingGui } from '../ziwei/patterns-dinggui';
import { detectDingPin } from '../ziwei/patterns-dingpin';
import type { ZiweiChart } from '../ziwei/types';
import { readChartCache } from './cache';
import { lookupViGlossary, mapViTermsToZh } from './glossary';
import { searchNishiNotes } from './nishi-search';

export interface McpToolExecutionContext {
  chartKey: string;
  chart: ZiweiChart;
  chartB?: ZiweiChart;
  allowDatasetDownload?: boolean;
  onStatus?: (stage: string, message: string) => void;
  onRawSource?: (sourceLabel: string, textZh: string) => void;
}

export interface McpToolDefinition {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
}

export const MCP_TOOL_DEFINITIONS: McpToolDefinition[] = [
  {
    name: 'tuvi_get_chart_structure',
    description:
      'Lấy cấu trúc đầy đủ của lá số Tử Vi hiện tại (12 cung, chính/phụ tinh, độ sáng, Tứ Hóa bản mệnh, Đại hạn, Lưu niên, cách cục cổ thư). Nếu là phiên hợp lá số thì trả cả lá số A và lá số B. Chỉ đọc.',
    inputSchema: {
      type: 'object',
      properties: {
        includeMinorStars: {
          type: 'boolean',
          description: 'Bao gồm toàn bộ phụ/tạp tinh trong mỗi cung (mặc định true).',
        },
      },
      required: [],
    },
  },
  {
    name: 'tuvi_get_dataset_reading',
    description:
      'Tra nguyên văn luận giải tiếng Trung từ bộ dữ liệu mở 518.400 lá số (Bản mệnh, 12 Đại hạn, Lưu niên 1–120 tuổi). Chỉ đọc.',
    inputSchema: {
      type: 'object',
      properties: {
        topic: {
          type: 'string',
          enum: [...TOPICS],
          description:
            'Chủ đề cần tra (overview, personality, love, career, wealth, health, family, children, move, friends, home, spirit, parents). Mặc định overview.',
        },
        scope: {
          type: 'string',
          enum: ['natal', 'daxian', 'liunian', 'all'],
          description: 'Phạm vi thời gian cần tra: natal (bản mệnh), daxian (đại hạn), liunian (lưu niên), hoặc all (mặc định all).',
        },
        age: {
          type: 'integer',
          description: 'Tuổi mụ (1–120) nếu muốn tra Lưu niên hoặc Đại hạn cụ thể.',
        },
        year: {
          type: 'integer',
          description: 'Năm âm/dương lịch cụ thể (ví dụ 2027) để quy đổi sang tuổi mụ tra Lưu niên.',
        },
      },
      required: [],
    },
  },
  {
    name: 'tuvi_search_nishi_notes',
    description:
      'Tìm kiếm trong 17 tập ghi chép bài giảng Thiên Kỷ của Nghê Hải Hạ (có số tập và mốc thời gian). Hỗ trợ từ khóa tiếng Trung hoặc tiếng Việt. Chỉ đọc.',
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Câu hỏi hoặc từ khóa cần tìm (chữ Hán hoặc tiếng Việt).',
        },
        keywords: {
          type: 'array',
          items: { type: 'string' },
          description: 'Danh sách từ khóa bổ sung (tên sao, cung, Tứ Hóa, cách cục bằng chữ Hán).',
        },
        limit: {
          type: 'integer',
          description: 'Số kết quả tối đa (mặc định 8, tối đa 15).',
        },
      },
      required: ['query'],
    },
  },
  {
    name: 'tuvi_search_classics',
    description:
      'Tra nguyên văn 3 bộ cổ thư Tử Vi (Cốt Tủy Phú, Tử Vi Đẩu Số Toàn Tập, Tử Vi Đẩu Số Toàn Thư). Chỉ đọc.',
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Cụm từ cần tìm trong cổ thư (chữ Hán hoặc tiếng Việt sẽ tự ánh xạ sang chữ Hán).',
        },
        limit: {
          type: 'integer',
          description: 'Số đoạn tối đa (mặc định 6, tối đa 15).',
        },
      },
      required: ['query'],
    },
  },
  {
    name: 'tuvi_get_heming_knowledge',
    description:
      'Tra kho tri thức luận cung Phu Thê và phương pháp hợp lá số của Nghê Hải Hạ (14 chính tinh ở Phu Thê, Tứ Hóa, sao đào hoa/cô khắc, tiêu chí chấm điểm). Chỉ đọc.',
    inputSchema: {
      type: 'object',
      properties: {
        majorStars: {
          type: 'array',
          items: { type: 'string' },
          description: 'Danh sách tên chính tinh (chữ Hán, ví dụ ["紫微", "贪狼"]) cần tra luận cung Phu Thê.',
        },
        includeMethodology: {
          type: 'boolean',
          description: 'Có trả kèm phương pháp hợp lá số 5 bước không (mặc định false).',
        },
      },
      required: [],
    },
  },
  {
    name: 'tuvi_get_vi_glossary',
    description:
      'Tra bảng thuật ngữ Hán–Việt chuẩn của app Tử Vi (`i18n-vi/thuat-ngu.tsv`) để dịch đồng nhất 100% với giao diện (dấu kiểu cũ Hóa/Hỏa/Thủy/Hỷ/Kỵ/Quý, Hãm, Tử Tức, Nô Bộc...). Chỉ đọc.',
    inputSchema: {
      type: 'object',
      properties: {
        terms: {
          type: 'array',
          items: { type: 'string' },
          description: 'Các thuật ngữ cần tra (bỏ trống để nhận nhóm thuật ngữ cốt lõi).',
        },
      },
      required: [],
    },
  },
  {
    name: 'tuvi_get_cached_readings',
    description:
      'Đọc lại các bài luận giải tiếng Việt đã lưu trong cache đĩa cho lá số hiện tại (dùng khi người dùng hỏi nối tiếp về các tab đã xem). Chỉ đọc.',
    inputSchema: {
      type: 'object',
      properties: {
        tabKey: {
          type: 'string',
          description: 'Khóa tab cụ thể (overview, love, career, wealth, health, personality...) hoặc bỏ trống để đọc tất cả tab đã luận.',
        },
      },
      required: [],
    },
  },
];

async function detectPatternsSafe(chart: ZiweiChart) {
  try {
    const mod = await import('../ziwei/patterns');
    return {
      patterns: mod.detectPatterns(chart).map(p => ({
        name: p.name,
        level: p.level,
        palaces: p.palaces,
        description: p.description,
        source: p.source,
        conditions: p.conditions,
      })),
      mingGongSummary: mod.getMingGongSummary(chart),
    };
  } catch {
    // Fallback when `server-only` throws in standalone CLI smoke test outside Next.js server runtime.
    const strict = [
      ...detectDingGui(chart).map(h => ({ name: h.name, level: 'excellent' as const, palaces: ['命宫'], description: h.note, source: `定贵局第${h.no}条` })),
      ...detectDingFu(chart).map(h => ({ name: h.name, level: 'good' as const, palaces: ['命宫'], description: h.note, source: `定富局第${h.no}条` })),
      ...detectDingPin(chart).map(h => ({ name: h.name, level: 'caution' as const, palaces: ['命宫'], description: h.note, source: `定贫贱局第${h.no}条` })),
    ];
    const ming = chart.palaces.find(p => p.branch === chart.mingGongBranch);
    return {
      patterns: strict,
      mingGongSummary: {
        stars: ming?.stars.filter(s => s.type === 'major').map(s => s.name) ?? [],
        keywords: [],
        nature: '',
      },
    };
  }
}

async function serializeChart(chart: ZiweiChart, includeMinorStars: boolean) {
  const { patterns, mingGongSummary } = await detectPatternsSafe(chart);
  const currentDx = chart.daXians[chart.currentDaXianIndex] ?? null;

  return {
    birthInfo: chart.birthInfo,
    lunarInfo: chart.lunarInfo,
    mingGong: BRANCHES[chart.mingGongBranch] ?? String(chart.mingGongBranch),
    shenGong: BRANCHES[chart.shenGongBranch] ?? String(chart.shenGongBranch),
    wuxingJuName: chart.wuxingJuName,
    yinYangGender: chart.yinYangGender,
    mingZhu: chart.mingZhu,
    shenZhu: chart.shenZhu,
    currentAge: chart.currentAge,
    currentDaXian: currentDx,
    daXians: chart.daXians,
    mingGongSummary,
    patterns,
    palaces: chart.palaces.map(p => ({
      name: p.name,
      branch: p.branch,
      branchName: BRANCHES[p.branch] ?? String(p.branch),
      stem: p.stem,
      stemName: STEMS[p.stem] ?? String(p.stem),
      isMingGong: Boolean(p.isMingGong),
      isShenGong: Boolean(p.isShenGong),
      isEmpty: Boolean(p.isEmpty),
      borrowedFromName: p.borrowedFromName,
      borrowedStars: p.borrowedStars,
      daXianAge: p.daXianAge,
      selfSihua: p.selfSihua,
      stars: p.stars
        .filter(s => includeMinorStars || s.type === 'major' || Boolean(s.siHua))
        .map(s => ({
          name: s.name,
          type: s.type,
          siHua: s.siHua,
          brightnessRaw: s.brightnessRaw,
        })),
    })),
  };
}

function asString(v: unknown): string | undefined {
  return typeof v === 'string' && v.trim() ? v.trim() : undefined;
}

function asInt(v: unknown): number | undefined {
  return typeof v === 'number' && Number.isFinite(v) ? Math.trunc(v) : undefined;
}

async function handleGetDatasetReading(
  args: Record<string, unknown>,
  ctx: McpToolExecutionContext,
) {
  const bi = ctx.chart.birthInfo;
  const rawTopic = asString(args.topic) ?? 'overview';
  const topic: Topic = (TOPICS as readonly string[]).includes(rawTopic)
    ? (rawTopic as Topic)
    : 'overview';
  const scope = (asString(args.scope) as 'natal' | 'daxian' | 'liunian' | 'all' | undefined) ?? 'all';
  const yearArg = asInt(args.year);
  const ageArg = asInt(args.age);
  const targetAge =
    ageArg ??
    (yearArg !== undefined
      ? yearArg - ctx.chart.lunarInfo.lunarYear + 1
      : ctx.chart.currentAge);

  const noDownload =
    process.env.TUVI_DATASET_NO_DOWNLOAD === '1' ||
    ctx.allowDatasetDownload === false;

  if (noDownload) {
    const hasCal =
      existsSync(path.join(DATA_DIR, 'calendar-1800-2099.json')) ||
      existsSync(path.join(DATA_DIR, 'solar-to-universal-bc4713-ad2099.jsonl.zst'));
    if (!hasCal) {
      return {
        available: false,
        reason: 'Kho dữ liệu 518.400 lá số chưa có bảng lịch tại máy (chế độ không tự tải đang bật).',
        fallbackGuidance:
          'Hãy luận giải trực tiếp dựa trên `tuvi_get_chart_structure`, `tuvi_search_nishi_notes`, `tuvi_search_classics` và `tuvi_get_vi_glossary`.',
      };
    }
  }

  const day = await lookupDay(bi.year, bi.month, bi.day);
  if (!day) {
    return {
      available: false,
      reason: `Bộ dữ liệu chỉ hỗ trợ ngày dương lịch từ 1800–2099 (không có ${bi.year}-${bi.month}-${bi.day}).`,
      fallbackGuidance:
        'Hãy luận giải trực tiếp từ cấu trúc lá số, ghi chép Nghê Hải Hạ và cổ thư.',
    };
  }

  const key = `${day.k}-${bi.hour}-${bi.gender}`;
  if (noDownload && !hasCachedChart(day.jz, key) && !(await hasLocalShard(day.jz))) {
    return {
      available: false,
      chartDatasetKey: key,
      reason: `Chưa có tệp dữ liệu năm Hoa Giáp #${day.jz} trên đĩa (chế độ không tự tải đang bật).`,
      fallbackGuidance:
        'Hãy luận giải trực tiếp từ cấu trúc lá số, ghi chép Nghê Hải Hạ và cổ thư.',
    };
  }

  const line = await getChartLine(day.jz, key, msg => {
    ctx.onStatus?.('dataset', msg);
  });
  if (!line) {
    return {
      available: false,
      chartDatasetKey: key,
      reason: `Không tìm thấy bản ghi ${key} trong bộ dữ liệu.`,
      fallbackGuidance:
        'Hãy luận giải trực tiếp từ cấu trúc lá số, ghi chép Nghê Hải Hạ và cổ thư.',
    };
  }

  const rec = JSON.parse(line) as ChartRecord;
  const sections: string[] = [];
  const result: Record<string, unknown> = {
    available: true,
    chartDatasetKey: key,
    jzName: rec.jzName,
    topic,
    mingBranchMatchesChart: rec.mingBranch === ctx.chart.mingGongBranch,
    datasetMingBranch: BRANCHES[rec.mingBranch] ?? rec.mingBranch,
    chartMingBranch: BRANCHES[ctx.chart.mingGongBranch] ?? ctx.chart.mingGongBranch,
  };

  if (scope === 'natal' || scope === 'all') {
    const text = rec.natal?.[topic];
    if (text) {
      result.natalReading = text;
      sections.push(`【本命 · ${topic}】\n${text}`);
    }
  }

  if (scope === 'daxian' || scope === 'all') {
    const dx = rec.daxian?.find(d => targetAge >= d.age[0] && targetAge <= d.age[1]);
    if (dx) {
      const text = dx.c?.[topic];
      result.daxianReading = {
        step: dx.step,
        age: dx.age,
        palace: dx.palace,
        text,
      };
      if (text) {
        sections.push(`【大限 · ${dx.age[0]}–${dx.age[1]}岁 · ${dx.palace}】\n${text}`);
      }
    }
  }

  if (scope === 'liunian' || scope === 'all') {
    const ln = rec.liunian?.find(l => l.age === targetAge);
    const targetYear = ctx.chart.lunarInfo.lunarYear + targetAge - 1;
    if (ln) {
      const text = ln.c?.[topic];
      result.liunianReading = {
        year: targetYear,
        age: targetAge,
        palace: ln.palace,
        text,
      };
      if (text) {
        sections.push(`【流年 · ${targetYear}年 · ${targetAge}岁 · ${ln.palace}】\n${text}`);
      }
    }
  }

  if (sections.length > 0) {
    ctx.onRawSource?.(`Bộ 518.400 lá số (${key} · ${rec.jzName})`, sections.join('\n\n———\n\n'));
  }

  return result;
}

export async function executeTuviTool(
  toolName: string,
  rawArgs: unknown,
  ctx: McpToolExecutionContext,
): Promise<unknown> {
  const args =
    rawArgs && typeof rawArgs === 'object' && !Array.isArray(rawArgs)
      ? (rawArgs as Record<string, unknown>)
      : {};

  switch (toolName) {
    case 'tuvi_get_chart_structure': {
      const includeMinor = args.includeMinorStars !== false;
      const chartA = await serializeChart(ctx.chart, includeMinor);
      if (ctx.chartB) {
        const chartB = await serializeChart(ctx.chartB, includeMinor);
        return {
          mode: 'heming',
          chartKey: ctx.chartKey,
          chartA,
          chartB,
        };
      }
      return {
        mode: 'single',
        chartKey: ctx.chartKey,
        chart: chartA,
      };
    }

    case 'tuvi_get_dataset_reading':
      return handleGetDatasetReading(args, ctx);

    case 'tuvi_search_nishi_notes': {
      const query = asString(args.query) ?? '';
      const keywords = Array.isArray(args.keywords)
        ? args.keywords.filter((x): x is string => typeof x === 'string')
        : undefined;
      const limit = asInt(args.limit) ?? 8;
      return searchNishiNotes(query, keywords, limit);
    }

    case 'tuvi_search_classics': {
      const query = asString(args.query) ?? '';
      const limit = Math.min(Math.max(1, asInt(args.limit) ?? 6), 15);
      const queriesToTry = [query, ...mapViTermsToZh(query)].filter(Boolean);
      const seen = new Set<string>();
      const hits = [];
      for (const q of queriesToTry) {
        for (const h of searchClassics(q, limit)) {
          if (seen.has(h.paragraphId)) continue;
          seen.add(h.paragraphId);
          hits.push({
            bookTitle: h.bookTitle,
            chapterTitle: h.chapterTitle,
            paragraphId: h.paragraphId,
            text: h.text.length > 500 ? `${h.text.slice(0, 500)}…` : h.text,
          });
          if (hits.length >= limit) break;
        }
        if (hits.length >= limit) break;
      }
      return { queriesUsed: queriesToTry.slice(0, 6), hits };
    }

    case 'tuvi_get_heming_knowledge': {
      const stars = Array.isArray(args.majorStars)
        ? args.majorStars.filter((x): x is string => typeof x === 'string')
        : [];
      const includeMethodology = Boolean(args.includeMethodology);
      const starDetails: Record<string, unknown> = {};
      if (stars.length > 0) {
        for (const s of stars) {
          if (s in STAR_IN_FUQI_GU) {
            starDetails[s] = STAR_IN_FUQI_GU[s];
          }
        }
      } else {
        Object.assign(starDetails, STAR_IN_FUQI_GU);
      }
      return {
        starInFuqiPalace: starDetails,
        sihuaInFuqiPalace: SIHUA_IN_FUQI_GU,
        marriageStarsBrief: MARRIAGE_STARS_BRIEF,
        hemingScoreCriteria: HEMING_SCORE_CRITERIA,
        methodology: includeMethodology ? HEMING_METHODOLOGY : undefined,
      };
    }

    case 'tuvi_get_vi_glossary': {
      const terms = Array.isArray(args.terms)
        ? args.terms.filter((x): x is string => typeof x === 'string')
        : undefined;
      return lookupViGlossary(terms);
    }

    case 'tuvi_get_cached_readings': {
      const cache = readChartCache(ctx.chartKey);
      if (!cache) {
        return {
          chartKey: ctx.chartKey,
          tabs: {},
          note: 'Chưa có bài luận giải nào được lưu cache cho lá số này.',
        };
      }
      const wantedKey = asString(args.tabKey);
      if (wantedKey) {
        return {
          chartKey: ctx.chartKey,
          tab: cache.tabs[wantedKey] ?? null,
        };
      }
      return {
        chartKey: ctx.chartKey,
        updatedAt: cache.updatedAt,
        tabs: Object.fromEntries(
          Object.entries(cache.tabs).map(([k, v]) => [
            k,
            {
              labelVi: v.labelVi,
              updatedAt: v.updatedAt,
              contentVi: v.contentVi,
              sources: v.sources,
            },
          ]),
        ),
      };
    }

    default:
      throw new Error(`Công cụ MCP \`${toolName}\` không được hỗ trợ.`);
  }
}
