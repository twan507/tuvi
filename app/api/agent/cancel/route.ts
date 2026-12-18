/**
 * API hủy lượt `agy` đang chạy cho một `sessionKey` (`tab:<chartKey>` hoặc `chat:<chartKey>`).
 */
import { cancelSession } from '@/lib/local-agent/session-manager';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { sessionKey?: string };
  const sessionKey = body.sessionKey?.trim() ?? '';
  if (!sessionKey) {
    return Response.json({ error: 'Thiếu sessionKey.' }, { status: 400 });
  }
  const cancelled = await cancelSession(sessionKey);
  return Response.json({ ok: true, cancelled });
}
