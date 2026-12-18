/**
 * API quản lý lịch sử các lá số đã luận giải hoặc đã hỏi đáp AI tại `local-data/vi-cache/`.
 */
import {
  deleteChartCache,
  listChartHistory,
  renameChartHistory,
  touchChartMetadata,
} from '@/lib/local-agent/cache';
import { closeChartSessions } from '@/lib/local-agent/session-manager';
import type { ZiweiChart } from '@/lib/ziwei/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  return Response.json({ items: listChartHistory() });
}

export async function PATCH(req: Request) {
  const body = (await req.json().catch(() => ({}))) as {
    chart?: ZiweiChart;
    chartKey?: string;
    name?: string;
  };

  if (typeof body.chartKey === 'string' && typeof body.name === 'string') {
    const cleanKey = body.chartKey.trim();
    if (!cleanKey) {
      return Response.json({ error: 'Thiếu khóa lá số (chartKey).' }, { status: 400 });
    }
    const renamed = renameChartHistory(cleanKey, body.name);
    return Response.json({ ok: renamed });
  }

  const chart = body.chart;
  const bi = chart?.birthInfo;
  if (
    !chart ||
    !bi ||
    !Number.isInteger(bi.hour) ||
    (bi.gender !== 'male' && bi.gender !== 'female')
  ) {
    return Response.json({ error: 'Thiếu thông tin lá số hợp lệ.' }, { status: 400 });
  }
  const updated = touchChartMetadata(chart);
  return Response.json({ ok: updated });
}

export async function DELETE(req: Request) {
  const { searchParams } = new URL(req.url);
  const chartKey = searchParams.get('chartKey')?.trim() ?? '';
  if (!chartKey) {
    return Response.json({ error: 'Thiếu khóa lá số (chartKey).' }, { status: 400 });
  }
  deleteChartCache(chartKey);
  await closeChartSessions(chartKey);
  return Response.json({ ok: true });
}
