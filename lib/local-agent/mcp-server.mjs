/**
 * Stdio MCP server cực nhẹ cho `agy` (`ServerName: "tuvi"`).
 * Hỗ trợ song song cả 2 framing NDJSON và Content-Length, chuyển tiếp `tools/list`
 * và `tools/call` qua bridge localhost có nonce 256-bit.
 */

const BRIDGE_URL = process.env.TUVI_BRIDGE_URL || '';
const MCP_NONCE = process.env.TUVI_MCP_NONCE || '';

function sendResponse(payload, framing) {
  const body = JSON.stringify(payload);
  if (framing === 'content-length') {
    const byteLen = Buffer.byteLength(body, 'utf8');
    process.stdout.write(`Content-Length: ${byteLen}\r\n\r\n${body}`);
  } else {
    process.stdout.write(`${body}\n`);
  }
}

async function callBridge(method, params) {
  if (!BRIDGE_URL || !MCP_NONCE) {
    throw new Error('Thiếu cấu hình TUVI_BRIDGE_URL hoặc TUVI_MCP_NONCE.');
  }
  const res = await fetch(`${BRIDGE_URL}/mcp-rpc`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Tuvi-Nonce': MCP_NONCE,
    },
    body: JSON.stringify({ method, params }),
    signal: AbortSignal.timeout(600_000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Bridge HTTP ${res.status}`);
  }
  return data;
}

async function handleJsonRpc(msg, framing) {
  if (!msg || typeof msg !== 'object') return;
  const id = msg.id;
  const method = msg.method;

  // Notifications have no id (or null id)
  if (id === undefined || id === null) {
    return;
  }

  try {
    if (method === 'initialize') {
      const requestedVersion =
        msg.params && typeof msg.params.protocolVersion === 'string'
          ? msg.params.protocolVersion
          : '2024-11-05';
      sendResponse(
        {
          jsonrpc: '2.0',
          id,
          result: {
            protocolVersion: requestedVersion,
            capabilities: {
              tools: { listChanged: false },
            },
            serverInfo: {
              name: 'tuvi',
              version: '1.0.0',
            },
          },
        },
        framing,
      );
      return;
    }

    if (method === 'ping') {
      sendResponse({ jsonrpc: '2.0', id, result: {} }, framing);
      return;
    }

    if (method === 'tools/list') {
      const data = await callBridge('tools/list', {});
      sendResponse(
        { jsonrpc: '2.0', id, result: { tools: data.tools || [] } },
        framing,
      );
      return;
    }

    if (method === 'tools/call') {
      const params = msg.params || {};
      const data = await callBridge('tools/call', {
        name: params.name,
        arguments: params.arguments || {},
      });
      const text =
        typeof data.result === 'string'
          ? data.result
          : JSON.stringify(data.result);
      sendResponse(
        {
          jsonrpc: '2.0',
          id,
          result: {
            content: [{ type: 'text', text }],
          },
        },
        framing,
      );
      return;
    }

    sendResponse(
      {
        jsonrpc: '2.0',
        id,
        error: { code: -32601, message: `Method not found: ${method}` },
      },
      framing,
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (method === 'tools/call') {
      sendResponse(
        {
          jsonrpc: '2.0',
          id,
          result: {
            isError: true,
            content: [{ type: 'text', text: message }],
          },
        },
        framing,
      );
    } else {
      sendResponse(
        {
          jsonrpc: '2.0',
          id,
          error: { code: -32000, message },
        },
        framing,
      );
    }
  }
}

let buffer = Buffer.alloc(0);
let queue = Promise.resolve();

function extractNextFrame() {
  // Trim leading whitespace/newlines
  let offset = 0;
  while (
    offset < buffer.length &&
    (buffer[offset] === 0x20 ||
      buffer[offset] === 0x09 ||
      buffer[offset] === 0x0d ||
      buffer[offset] === 0x0a)
  ) {
    offset += 1;
  }
  if (offset > 0) {
    buffer = buffer.subarray(offset);
  }
  if (buffer.length === 0) return null;

  // NDJSON framing
  if (buffer[0] === 0x7b || buffer[0] === 0x5b) {
    const nl = buffer.indexOf(0x0a);
    if (nl === -1) return null;
    const raw = buffer.subarray(0, nl).toString('utf8').trim();
    buffer = buffer.subarray(nl + 1);
    return { framing: 'ndjson', payload: raw };
  }

  // Content-Length framing
  let sepIdx = buffer.indexOf('\r\n\r\n');
  let sepLen = 4;
  if (sepIdx === -1) {
    sepIdx = buffer.indexOf('\n\n');
    sepLen = 2;
  }
  if (sepIdx === -1) return null;

  const headerBlock = buffer.subarray(0, sepIdx).toString('ascii');
  const match = headerBlock.match(/Content-Length:\s*(\d+)/i);
  if (!match) {
    // Skip invalid header line to recover
    buffer = buffer.subarray(sepIdx + sepLen);
    return null;
  }
  const len = Number(match[1]);
  const bodyStart = sepIdx + sepLen;
  if (buffer.length < bodyStart + len) return null;

  const payload = buffer.subarray(bodyStart, bodyStart + len).toString('utf8');
  buffer = buffer.subarray(bodyStart + len);
  return { framing: 'content-length', payload };
}

process.stdin.on('data', chunk => {
  const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
  buffer = Buffer.concat([buffer, buf]);
  while (true) {
    const frame = extractNextFrame();
    if (!frame) break;
    queue = queue
      .then(async () => {
        if (!frame.payload) return;
        const parsed = JSON.parse(frame.payload);
        await handleJsonRpc(parsed, frame.framing);
      })
      .catch(err => {
        process.stderr.write(
          `[tuvi-mcp] error: ${err instanceof Error ? err.message : String(err)}\n`,
        );
      });
  }
});

process.stdin.on('end', () => {
  queue.finally(() => process.exit(0));
});
