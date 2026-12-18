/**
 * Bridge HTTP nội bộ trên `127.0.0.1:0` kèm nonce 256-bit xác thực hằng thời gian.
 * Cho phép tiến trình con `mcp-server.mjs` (spawn bởi `agy`) gọi thẳng các công cụ
 * TypeScript trong cùng tiến trình Next.js mà không trùng khóa đọc đĩa.
 */
import crypto from 'node:crypto';
import http from 'node:http';
import { executeTuviTool, MCP_TOOL_DEFINITIONS, type McpToolExecutionContext } from './mcp-tools';
import { ALLOWED_TUVI_TOOLS } from './policy';

interface BridgeState {
  server: http.Server | null;
  url: string | null;
  startPromise: Promise<string> | null;
  contexts: Map<string, McpToolExecutionContext>;
}

const g = globalThis as { __tuviMcpBridge?: BridgeState };

function getState(): BridgeState {
  if (!g.__tuviMcpBridge) {
    g.__tuviMcpBridge = {
      server: null,
      url: null,
      startPromise: null,
      contexts: new Map(),
    };
  }
  return g.__tuviMcpBridge;
}

const ALLOWED_SET = new Set<string>(ALLOWED_TUVI_TOOLS);

function verifyNonce(headerNonce: string | undefined, contexts: Map<string, McpToolExecutionContext>): McpToolExecutionContext | null {
  if (!headerNonce || headerNonce.length < 32) return null;
  const givenBuf = Buffer.from(headerNonce, 'utf8');
  for (const [registeredNonce, ctx] of contexts.entries()) {
    const regBuf = Buffer.from(registeredNonce, 'utf8');
    if (regBuf.length === givenBuf.length && crypto.timingSafeEqual(regBuf, givenBuf)) {
      return ctx;
    }
  }
  return null;
}

async function readJsonBody(req: http.IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buf.length;
    if (total > 2 * 1024 * 1024) {
      throw new Error('Request payload too large');
    }
    chunks.push(buf);
  }
  const text = Buffer.concat(chunks).toString('utf8');
  return text ? (JSON.parse(text) as Record<string, unknown>) : {};
}

export async function ensureBridgeServer(): Promise<string> {
  const state = getState();
  if (state.url && state.server?.listening) {
    return state.url;
  }
  if (state.startPromise) {
    return state.startPromise;
  }

  state.startPromise = new Promise<string>((resolve, reject) => {
    const server = http.createServer(async (req, res) => {
      try {
        const remote = req.socket.remoteAddress ?? '';
        if (
          remote !== '127.0.0.1' &&
          remote !== '::1' &&
          remote !== '::ffff:127.0.0.1'
        ) {
          res.writeHead(403, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Loopback only' }));
          return;
        }

        if (req.method !== 'POST' || req.url !== '/mcp-rpc') {
          res.writeHead(404, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Not found' }));
          return;
        }

        const headerNonce =
          typeof req.headers['x-tuvi-nonce'] === 'string'
            ? req.headers['x-tuvi-nonce']
            : undefined;
        const ctx = verifyNonce(headerNonce, state.contexts);
        if (!ctx) {
          res.writeHead(401, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Invalid or expired MCP session nonce' }));
          return;
        }

        const body = await readJsonBody(req);
        const method = typeof body.method === 'string' ? body.method : '';

        if (method === 'tools/list') {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ tools: MCP_TOOL_DEFINITIONS }));
          return;
        }

        if (method === 'tools/call') {
          const params =
            body.params && typeof body.params === 'object'
              ? (body.params as Record<string, unknown>)
              : {};
          const toolName = typeof params.name === 'string' ? params.name : '';
          if (!ALLOWED_SET.has(toolName)) {
            res.writeHead(403, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: `Tool \`${toolName}\` is not allowed` }));
            return;
          }
          const result = await executeTuviTool(toolName, params.arguments, ctx);
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ result }));
          return;
        }

        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: `Unsupported bridge method: ${method}` }));
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: msg }));
      }
    });

    server.on('error', err => {
      state.startPromise = null;
      reject(err);
    });

    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      if (!addr || typeof addr === 'string') {
        reject(new Error('Failed to bind MCP bridge on 127.0.0.1'));
        return;
      }
      server.unref();
      state.server = server;
      state.url = `http://127.0.0.1:${addr.port}`;
      state.startPromise = null;
      resolve(state.url);
    });
  });

  return state.startPromise;
}

export function registerSessionContext(ctx: McpToolExecutionContext): string {
  const nonce = `tuvi_s_${crypto.randomBytes(32).toString('hex')}`;
  getState().contexts.set(nonce, ctx);
  return nonce;
}

export function updateSessionContext(
  nonce: string,
  patch: Partial<McpToolExecutionContext>,
): void {
  const ctx = getState().contexts.get(nonce);
  if (!ctx) return;
  Object.assign(ctx, patch);
}

export function revokeSessionContext(nonce: string): void {
  getState().contexts.delete(nonce);
}

export async function closeBridgeServer(): Promise<void> {
  const state = getState();
  state.contexts.clear();
  state.url = null;
  state.startPromise = null;
  if (state.server) {
    const srv = state.server;
    state.server = null;
    await new Promise<void>(resolve => {
      srv.close(() => resolve());
    });
  }
}
