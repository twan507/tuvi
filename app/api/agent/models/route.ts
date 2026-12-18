/**
 * API đọc danh sách model thực tế mà `agy` ACP hỗ trợ trên máy hiện tại.
 */
import { getAvailableModels } from '@/lib/local-agent/session-manager';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const refresh = searchParams.get('refresh') === '1';
  try {
    const info = await getAvailableModels(refresh);
    return Response.json(info);
  } catch (err) {
    return Response.json({
      availableModels: [],
      error: err instanceof Error ? err.message : String(err),
    });
  }
}
