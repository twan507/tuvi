/**
 * API cửa sổ Chat hỏi thêm theo lá số (tách nhiều cuộc trò chuyện độc lập + lưu cache đĩa).
 */
import { deleteChatThread, renameChatThread } from '@/lib/local-agent/cache';
import { closeChatThreadSession, runChatTurn } from '@/lib/local-agent/session-manager';
import { createAgentEventStream } from '@/lib/local-agent/sse';
import type { ZiweiChart } from '@/lib/ziwei/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface ChatPostBody {
  chart?: ZiweiChart;
  message?: string;
  threadId?: string;
  modelId?: string;
  reset?: boolean;
  allowDatasetDownload?: boolean;
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as ChatPostBody;
  const chart = body.chart;
  const bi = chart?.birthInfo;
  const message = body.message?.trim() ?? '';

  if (
    !chart ||
    !bi ||
    !Number.isInteger(bi.hour) ||
    (bi.gender !== 'male' && bi.gender !== 'female')
  ) {
    return Response.json({ error: 'Thiếu thông tin lá số hợp lệ (chart.birthInfo).' }, { status: 400 });
  }
  if (!message) {
    return Response.json({ error: 'Nội dung câu hỏi không được để trống.' }, { status: 400 });
  }

  return createAgentEventStream(async emit => {
    await runChatTurn({
      chart,
      message,
      threadId: body.threadId?.trim() || undefined,
      modelId: body.modelId?.trim() || undefined,
      reset: Boolean(body.reset),
      allowDatasetDownload: body.allowDatasetDownload,
      signal: req.signal,
      onEvent: emit,
    });
  });
}

export async function DELETE(req: Request) {
  const { searchParams } = new URL(req.url);
  const chartKey = searchParams.get('chartKey')?.trim() ?? '';
  const threadId = searchParams.get('threadId')?.trim() ?? '';
  if (!chartKey || !threadId) {
    return Response.json({ error: 'Thiếu chartKey hoặc threadId.' }, { status: 400 });
  }
  deleteChatThread(chartKey, threadId);
  await closeChatThreadSession(chartKey, threadId);
  return Response.json({ ok: true });
}

interface ChatPatchBody {
  chartKey?: string;
  threadId?: string;
  title?: string;
}

export async function PATCH(req: Request) {
  const body = (await req.json().catch(() => ({}))) as ChatPatchBody;
  const chartKey = body.chartKey?.trim() ?? '';
  const threadId = body.threadId?.trim() ?? '';
  if (!chartKey || !threadId) {
    return Response.json({ error: 'Thiếu chartKey hoặc threadId.' }, { status: 400 });
  }
  const result = renameChatThread(
    chartKey,
    threadId,
    typeof body.title === 'string' ? body.title : '',
  );
  return Response.json(result);
}
