/**
 * Driver `agy` ACP v1 JSON-RPC 2.0 over stdio với kiểm soát quyền fail-closed và hủy lượt.
 * Port trực tiếp từ `alo247-core/src/agent/acp.rs`.
 */
import { type ChildProcessWithoutNullStreams, spawn } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import {
  buildAgyCommandSpec,
  buildSanitizedEnv,
  ensureIsolatedAgyProfile,
  findAgyExecutable,
  getAgentSessionsDir,
  validateSessionCwd,
} from './isolation';
import { classifyAcpTool, evaluatePermission } from './policy';
import type { AgentStreamEvent, AgyModelOption, ToolStatus } from './types';

const HANDSHAKE_TIMEOUT_MS = 60_000;
const CANCEL_TIMEOUT_MS = 12_000;
const STDERR_TAIL_LIMIT = 24;

interface PermissionOption {
  optionId: string;
  kind: 'allow_once' | 'allow_always' | 'reject_once' | 'reject_always';
}

interface PendingPrompt {
  rpcId: number;
  cancelledByUser: boolean;
  emittedTurnUsage: boolean;
  onEvent: (ev: AgentStreamEvent) => void;
  resolve: (stopReason: 'end_turn' | 'cancelled' | 'max_tokens' | 'error') => void;
  reject: (err: Error) => void;
}

function looksLikeAuthNeeded(text: string): boolean {
  const lower = text.toLowerCase();
  return (
    lower.includes('authenticate') ||
    lower.includes('no browser is available') ||
    lower.includes('not logged in') ||
    lower.includes('agy login') ||
    lower.includes('unauthenticated') ||
    lower.includes('credential')
  );
}

function mapAcpStatus(raw: string): ToolStatus {
  const norm = raw.trim().toLowerCase();
  if (norm === 'pending') return 'pending';
  if (norm === 'in_progress' || norm === 'running') return 'running';
  if (norm === 'completed' || norm === 'done') return 'completed';
  if (norm === 'denied') return 'denied';
  return 'failed';
}

function extractAcpOutputText(update: Record<string, unknown>): string | undefined {
  const rawOutput = update.rawOutput;
  if (typeof rawOutput === 'string' && rawOutput.trim()) {
    return rawOutput.slice(0, 600);
  }
  if (rawOutput !== undefined && rawOutput !== null) {
    return JSON.stringify(rawOutput).slice(0, 600);
  }
  if (Array.isArray(update.content)) {
    const texts: string[] = [];
    for (const item of update.content) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Record<string, unknown>;
      const nested =
        obj.content && typeof obj.content === 'object'
          ? (obj.content as Record<string, unknown>).text
          : undefined;
      if (typeof nested === 'string' && nested) texts.push(nested);
      else if (typeof obj.text === 'string' && obj.text) texts.push(obj.text);
    }
    if (texts.length > 0) return texts.join('\n').slice(0, 600);
  }
  return undefined;
}

function parsePermissionOptions(rawOptions: unknown): PermissionOption[] {
  if (!Array.isArray(rawOptions)) return [];
  const out: PermissionOption[] = [];
  for (const item of rawOptions) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const optionId = typeof obj.optionId === 'string' ? obj.optionId : '';
    const kind = typeof obj.kind === 'string' ? obj.kind : '';
    if (
      optionId &&
      (kind === 'allow_once' ||
        kind === 'allow_always' ||
        kind === 'reject_once' ||
        kind === 'reject_always')
    ) {
      out.push({ optionId, kind });
    }
  }
  return out;
}

function pickOption(
  options: PermissionOption[],
  wanted: PermissionOption['kind'][],
): string | null {
  for (const w of wanted) {
    const found = options.find(o => o.kind === w);
    if (found) return found.optionId;
  }
  return null;
}

function parseAcpUsage(payload: Record<string, unknown>): AgentStreamEvent | null {
  const meta = payload._meta as Record<string, unknown> | undefined;
  const agyMeta = meta?.antigravity as Record<string, unknown> | undefined;
  const turnUsage =
    (agyMeta?.turnUsage as Record<string, unknown> | undefined) ??
    (payload.usage as Record<string, unknown> | undefined);

  if (turnUsage && typeof turnUsage === 'object') {
    const inputTokens =
      typeof turnUsage.inputTokens === 'number' ? turnUsage.inputTokens : 0;
    const outputTokens =
      typeof turnUsage.outputTokens === 'number' ? turnUsage.outputTokens : 0;
    const cachedInputTokens =
      typeof turnUsage.cachedReadTokens === 'number' &&
      turnUsage.cachedReadTokens > 0
        ? turnUsage.cachedReadTokens
        : undefined;
    const totalTokens =
      typeof turnUsage.totalTokens === 'number'
        ? turnUsage.totalTokens
        : undefined;
    return {
      type: 'usage',
      inputTokens,
      outputTokens,
      cachedInputTokens,
      totalTokens,
    };
  }
  return null;
}

async function removeDirWithRetries(dir: string): Promise<void> {
  for (let i = 0; i < 12; i += 1) {
    try {
      rmSync(dir, { recursive: true, force: true });
      return;
    } catch {
      await new Promise(r => setTimeout(r, 120));
    }
  }
}

function parseAvailableModels(rawModels: unknown): {
  currentModelId?: string;
  availableModels: AgyModelOption[];
} {
  if (!rawModels || typeof rawModels !== 'object') {
    return { availableModels: [] };
  }
  const obj = rawModels as Record<string, unknown>;
  const currentModelId =
    typeof obj.currentModelId === 'string' && obj.currentModelId.trim()
      ? obj.currentModelId.trim()
      : undefined;
  const rawList = Array.isArray(obj.availableModels) ? obj.availableModels : [];
  const availableModels: AgyModelOption[] = [];
  for (const item of rawList) {
    if (!item || typeof item !== 'object') continue;
    const entry = item as Record<string, unknown>;
    const modelId = typeof entry.modelId === 'string' ? entry.modelId.trim() : '';
    const name = typeof entry.name === 'string' && entry.name.trim() ? entry.name.trim() : modelId;
    if (modelId) {
      availableModels.push({ modelId, name });
    }
  }
  return { currentModelId, availableModels };
}

export class AgyAcpSession {
  readonly sessionId: string;
  readonly sessionDir: string;
  model?: string;
  readonly availableModels: AgyModelOption[];
  readonly agentVersion?: string;

  private child: ChildProcessWithoutNullStreams;
  private acpSessionId: string;
  private nextRpcId: number;
  private safeReadRoots: string[];
  private blockedRoots: string[];
  private pendingRpcWaiters = new Map<
    number,
    { resolve: (msg: Record<string, unknown>) => void; reject: (err: Error) => void }
  >();
  private activePrompt: PendingPrompt | null = null;
  private activePromptDone: Promise<void> | null = null;
  private resolveActivePromptDone: (() => void) | null = null;
  private deniedTools = new Set<string>();
  private stderrTail: string[] = [];
  private closed = false;
  private cancelTimer: NodeJS.Timeout | null = null;
  private rl: readline.Interface;
  private onUnexpectedClose?: () => void;

  private constructor(params: {
    sessionId: string;
    sessionDir: string;
    child: ChildProcessWithoutNullStreams;
    rl: readline.Interface;
    acpSessionId: string;
    nextRpcId: number;
    safeReadRoots: string[];
    blockedRoots: string[];
    model?: string;
    availableModels?: AgyModelOption[];
    agentVersion?: string;
  }) {
    this.sessionId = params.sessionId;
    this.sessionDir = params.sessionDir;
    this.child = params.child;
    this.rl = params.rl;
    this.acpSessionId = params.acpSessionId;
    this.nextRpcId = params.nextRpcId;
    this.safeReadRoots = params.safeReadRoots;
    this.blockedRoots = params.blockedRoots;
    this.model = params.model;
    this.availableModels = params.availableModels ?? [];
    this.agentVersion = params.agentVersion;
  }

  static async probeModels(repoRoot = process.cwd()): Promise<{
    defaultModelId?: string;
    availableModels: AgyModelOption[];
    agentVersion?: string;
  }> {
    const agyExe = findAgyExecutable();
    if (!agyExe) {
      throw new Error(
        'Chưa tìm thấy Antigravity CLI (`agy`) trên máy. Hãy cài đặt và đăng nhập bằng `agy login`.',
      );
    }
    const profileDir = ensureIsolatedAgyProfile(repoRoot);
    const cmdSpec = buildAgyCommandSpec(agyExe, profileDir);
    const child = spawn(cmdSpec.program, cmdSpec.args, {
      cwd: repoRoot,
      env: buildSanitizedEnv(),
      stdio: ['pipe', 'pipe', 'pipe'],
      windowsHide: true,
    });

    const rl = readline.createInterface({ input: child.stdout });
    const waiters = new Map<number, (msg: Record<string, unknown>) => void>();
    const send = (payload: Record<string, unknown>) =>
      new Promise<Record<string, unknown>>((resolve, reject) => {
        const id = Number(payload.id);
        const timer = setTimeout(() => {
          waiters.delete(id);
          reject(new Error('Quá thời gian kiểm tra danh sách model từ agy.'));
        }, 25_000);
        waiters.set(id, msg => {
          clearTimeout(timer);
          resolve(msg);
        });
        child.stdin.write(`${JSON.stringify(payload)}\n`, 'utf8', err => {
          if (err) {
            clearTimeout(timer);
            waiters.delete(id);
            reject(err);
          }
        });
      });

    rl.on('line', line => {
      const t = line.trim();
      if (!t) return;
      try {
        const msg = JSON.parse(t) as Record<string, unknown>;
        if (typeof msg.id === 'number' && !msg.method) {
          const w = waiters.get(msg.id);
          if (w) {
            waiters.delete(msg.id);
            w(msg);
          }
        }
      } catch {
        // Ignore non-JSON lines
      }
    });

    try {
      const initResp = await send({
        jsonrpc: '2.0',
        id: 1,
        method: 'initialize',
        params: {
          protocolVersion: 1,
          clientCapabilities: {
            fs: { readTextFile: false, writeTextFile: false },
            terminal: false,
          },
          clientInfo: { name: 'tuvi-model-probe', version: '0.1.0' },
        },
      });
      const initResult = (initResp.result ?? {}) as Record<string, unknown>;
      const agentInfo = initResult.agentInfo as Record<string, unknown> | undefined;
      const agentVersion =
        typeof agentInfo?.version === 'string' ? agentInfo.version : undefined;

      const newResp = await send({
        jsonrpc: '2.0',
        id: 2,
        method: 'session/new',
        params: { cwd: repoRoot, mcpServers: [] },
      });
      if (newResp.error) {
        const errText = JSON.stringify(newResp.error);
        if (looksLikeAuthNeeded(errText)) {
          throw new Error('`agy` chưa đăng nhập. Hãy mở terminal và chạy `agy login`.');
        }
        throw new Error(`Không đọc được danh sách model từ agy: ${errText}`);
      }
      const newResult = (newResp.result ?? {}) as Record<string, unknown>;
      const { currentModelId, availableModels } = parseAvailableModels(newResult.models);
      return { defaultModelId: currentModelId, availableModels, agentVersion };
    } finally {
      try {
        rl.close();
      } catch {}
      try {
        child.stdin.end();
      } catch {}
      try {
        child.kill();
      } catch {}
    }
  }

  static async start(opts: {
    sessionId: string;
    bridgeUrl: string;
    nonce: string;
    repoRoot?: string;
    modelId?: string;
    systemPromptAppend?: string;
    onUnexpectedClose?: () => void;
  }): Promise<AgyAcpSession> {
    const repoRoot = opts.repoRoot ?? process.cwd();
    const agyExe = findAgyExecutable();
    if (!agyExe) {
      throw new Error(
        'Chưa tìm thấy Antigravity CLI (`agy`) trên máy. Hãy cài đặt và đăng nhập bằng `agy login`.',
      );
    }

    const profileDir = ensureIsolatedAgyProfile(repoRoot);
    const sessionsBase = getAgentSessionsDir(repoRoot);
    const safeDirName = opts.sessionId.replace(/[^a-zA-Z0-9_-]/g, '_');
    const sessionDir = path.join(/*turbopackIgnore: true*/ sessionsBase, safeDirName);
    validateSessionCwd(sessionDir);
    mkdirSync(/*turbopackIgnore: true*/ sessionDir, { recursive: true });

    const mcpServerPath = path.resolve(
      repoRoot,
      'lib',
      'local-agent',
      'mcp-server.mjs',
    );
    const cmdSpec = buildAgyCommandSpec(agyExe, profileDir);
    const child = spawn(cmdSpec.program, cmdSpec.args, {
      cwd: sessionDir,
      env: buildSanitizedEnv(),
      stdio: ['pipe', 'pipe', 'pipe'],
      windowsHide: true,
    });

    const stderrTail: string[] = [];
    const stderrRl = readline.createInterface({ input: child.stderr });
    stderrRl.on('line', line => {
      const t = line.trim();
      if (!t) return;
      if (stderrTail.length >= STDERR_TAIL_LIMIT) stderrTail.shift();
      stderrTail.push(t);
    });

    const mcpSchemaDir = path.join(/*turbopackIgnore: true*/ profileDir,
      'antigravity-cli',
      'mcp',
      'tuvi',
    );
    const safeReadRoots = [sessionDir, mcpSchemaDir];
    const blockedRoots = [
      path.join(process.env.USERPROFILE || '', '.gemini'),
      path.join(process.env.USERPROFILE || '', '.claude'),
    ].filter(Boolean);

    const rl = readline.createInterface({ input: child.stdout });
    const session = new AgyAcpSession({
      sessionId: opts.sessionId,
      sessionDir,
      child,
      rl,
      acpSessionId: opts.sessionId,
      nextRpcId: 1,
      safeReadRoots,
      blockedRoots,
    });
    session.stderrTail = stderrTail;
    session.onUnexpectedClose = opts.onUnexpectedClose;
    session.attachListeners();

    try {
      const initId = session.nextRpcId++;
      await session.writeRpc({
        jsonrpc: '2.0',
        id: initId,
        method: 'initialize',
        params: {
          protocolVersion: 1,
          clientCapabilities: {
            fs: { readTextFile: false, writeTextFile: false },
            terminal: false,
          },
          clientInfo: {
            name: 'tuvi-local-agent',
            version: '0.1.0',
          },
        },
      });
      const initResp = await session.waitRpcResponse(
        initId,
        HANDSHAKE_TIMEOUT_MS,
        'initialize',
      );
      if (initResp.error) {
        const errText = JSON.stringify(initResp.error);
        if (looksLikeAuthNeeded(errText)) {
          throw new Error('`agy` chưa đăng nhập. Hãy mở terminal và chạy `agy login`.');
        }
        throw new Error(`Lỗi initialize từ agy: ${errText}`);
      }

      const initResult = (initResp.result ?? {}) as Record<string, unknown>;
      const agentInfo = initResult.agentInfo as Record<string, unknown> | undefined;
      const agentVersion =
        typeof agentInfo?.version === 'string' ? agentInfo.version : undefined;

      const newId = session.nextRpcId++;
      await session.writeRpc({
        jsonrpc: '2.0',
        id: newId,
        method: 'session/new',
        params: {
          cwd: sessionDir,
          mcpServers: [
            {
              name: 'tuvi',
              command: process.execPath,
              args: [mcpServerPath],
              env: [
                { name: 'TUVI_BRIDGE_URL', value: opts.bridgeUrl },
                { name: 'TUVI_MCP_NONCE', value: opts.nonce },
              ],
            },
          ],
          ...(opts.systemPromptAppend
            ? {
                _meta: {
                  antigravity: {
                    systemPrompt: { append: opts.systemPromptAppend },
                  },
                },
              }
            : {}),
        },
      });
      const newResp = await session.waitRpcResponse(
        newId,
        HANDSHAKE_TIMEOUT_MS,
        'session/new',
      );
      if (newResp.error) {
        const errText = JSON.stringify(newResp.error);
        if (looksLikeAuthNeeded(errText)) {
          throw new Error('`agy` chưa đăng nhập. Hãy mở terminal và chạy `agy login`.');
        }
        throw new Error(`Lỗi session/new từ agy: ${errText}`);
      }

      const newResult = (newResp.result ?? {}) as Record<string, unknown>;
      if (typeof newResult.sessionId === 'string' && newResult.sessionId) {
        session.acpSessionId = newResult.sessionId;
      }
      const { currentModelId, availableModels } = parseAvailableModels(newResult.models);
      session.model = currentModelId;
      (session.availableModels as AgyModelOption[]).push(...availableModels);
      Object.assign(session, { agentVersion });

      const requestedModel = opts.modelId?.trim();
      if (requestedModel && requestedModel !== session.model) {
        await session.setModel(requestedModel).catch(() => false);
      }

      return session;
    } catch (err) {
      await session.close();
      throw err;
    }
  }

  private attachListeners(): void {
    this.rl.on('line', line => {
      const trimmed = line.trim();
      if (!trimmed) return;
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(trimmed) as Record<string, unknown>;
      } catch {
        if (looksLikeAuthNeeded(trimmed) && this.activePrompt) {
          this.activePrompt.onEvent({
            type: 'notice',
            level: 'warn',
            message: 'Antigravity CLI yêu cầu đăng nhập: hãy mở terminal và chạy `agy login`.',
          });
        }
        return;
      }

      this.handleInboundMessage(msg).catch(err => {
        if (this.activePrompt) {
          this.activePrompt.onEvent({
            type: 'notice',
            level: 'error',
            message: `Lỗi xử lý ACP: ${err instanceof Error ? err.message : String(err)}`,
          });
        }
      });
    });

    this.child.on('exit', () => {
      this.closed = true;
      const tail = this.stderrTail.join(' | ');
      const auth = looksLikeAuthNeeded(tail);

      for (const [, waiter] of this.pendingRpcWaiters) {
        waiter.reject(
          new Error(
            auth
              ? '`agy` chưa đăng nhập. Hãy mở terminal và chạy `agy login`.'
              : `Tiến trình agy đã thoát sớm${tail ? `: ${tail}` : '.'}`,
          ),
        );
      }
      this.pendingRpcWaiters.clear();

      if (this.activePrompt) {
        const active = this.activePrompt;
        this.activePrompt = null;
        this.clearCancelTimer();
        active.onEvent({
          type: 'notice',
          level: 'error',
          message: auth
            ? '`agy` chưa đăng nhập hoặc phiên hết hạn. Hãy chạy `agy login`.'
            : `Tiến trình agy đã thoát bất ngờ${tail ? `: ${tail}` : '.'}`,
        });
        active.onEvent({ type: 'turn_ended', stopReason: 'error' });
        active.resolve('error');
      }
      this.markPromptSettled();

      this.onUnexpectedClose?.();
    });
  }

  private async handleInboundMessage(msg: Record<string, unknown>): Promise<void> {
    const method = typeof msg.method === 'string' ? msg.method : undefined;
    const rawId = msg.id;

    // 1. Agent -> Client RPC request (has method + non-null id)
    if (method && rawId !== undefined && rawId !== null) {
      if (method === 'session/request_permission') {
        const params = (msg.params ?? {}) as Record<string, unknown>;
        const toolCall = (params.toolCall ?? {}) as Record<string, unknown>;
        const tcId =
          typeof toolCall.toolCallId === 'string' ? toolCall.toolCallId.trim() : '';
        const classified = classifyAcpTool(toolCall);
        const options = parsePermissionOptions(params.options);
        const decision = evaluatePermission(
          classified,
          this.safeReadRoots,
          this.blockedRoots,
        );

        if (decision.decision === 'allow') {
          const optId = pickOption(options, ['allow_once', 'allow_always']);
          await this.writeRpc({
            jsonrpc: '2.0',
            id: rawId,
            result: optId
              ? { outcome: { outcome: 'selected', optionId: optId } }
              : { outcome: { outcome: 'cancelled' } },
          });
        } else {
          const optId = pickOption(options, ['reject_once', 'reject_always']);
          await this.writeRpc({
            jsonrpc: '2.0',
            id: rawId,
            result: optId
              ? { outcome: { outcome: 'selected', optionId: optId } }
              : { outcome: { outcome: 'cancelled' } },
          });
          if (tcId) {
            this.deniedTools.add(tcId);
            this.activePrompt?.onEvent({
              type: 'tool_call_update',
              toolCallId: tcId,
              status: 'denied',
              outputPreview: decision.reasonVi,
            });
          }
        }
      } else {
        await this.writeRpc({
          jsonrpc: '2.0',
          id: rawId,
          error: { code: -32601, message: `Unsupported client method: ${method}` },
        });
      }
      return;
    }

    // 2. Notification: `session/update`
    if (method === 'session/update') {
      const params = (msg.params ?? {}) as Record<string, unknown>;
      if (
        typeof params.sessionId === 'string' &&
        params.sessionId !== this.acpSessionId
      ) {
        return;
      }
      const update = (params.update ?? {}) as Record<string, unknown>;
      const kind = typeof update.sessionUpdate === 'string' ? update.sessionUpdate : '';
      const active = this.activePrompt;
      if (!active) return;

      if (kind === 'agent_message_chunk') {
        const content = update.content as Record<string, unknown> | undefined;
        if (typeof content?.text === 'string' && content.text) {
          active.onEvent({ type: 'agent_text', text: content.text });
        }
      } else if (kind === 'agent_thought_chunk') {
        const content = update.content as Record<string, unknown> | undefined;
        if (typeof content?.text === 'string' && content.text) {
          active.onEvent({ type: 'agent_thought', text: content.text });
        }
      } else if (kind === 'tool_call') {
        const tcId =
          typeof update.toolCallId === 'string' ? update.toolCallId.trim() : '';
        if (!tcId) return;
        const classified = classifyAcpTool(update);
        const rawStatus =
          typeof update.status === 'string' ? update.status : 'running';
        active.onEvent({
          type: 'tool_call',
          toolCallId: tcId,
          tool: classified.tool ?? classified.kind,
          titleVi: classified.titleVi,
          status: mapAcpStatus(rawStatus),
          input: classified.input,
        });
      } else if (kind === 'tool_call_update') {
        const tcId =
          typeof update.toolCallId === 'string' ? update.toolCallId.trim() : '';
        if (!tcId) return;
        const rawStatus =
          typeof update.status === 'string' ? update.status : 'running';
        const outputPreview = extractAcpOutputText(update);
        const isSettingsDeny =
          rawStatus === 'failed' &&
          Boolean(outputPreview?.includes('Matches user-configured deny rule'));
        const status: ToolStatus =
          isSettingsDeny ||
          (this.deniedTools.has(tcId) &&
            (rawStatus === 'failed' || rawStatus === 'cancelled' || rawStatus === 'denied'))
            ? 'denied'
            : mapAcpStatus(rawStatus);
        active.onEvent({
          type: 'tool_call_update',
          toolCallId: tcId,
          status,
          outputPreview,
        });
      } else if (kind === 'usage_update') {
        const usageEv = parseAcpUsage(update);
        if (usageEv) {
          active.emittedTurnUsage = true;
          active.onEvent(usageEv);
        }
      }
      return;
    }

    // 3. JSON-RPC responses
    if (typeof rawId === 'number') {
      const waiter = this.pendingRpcWaiters.get(rawId);
      if (waiter) {
        this.pendingRpcWaiters.delete(rawId);
        waiter.resolve(msg);
        return;
      }

      if (this.activePrompt && this.activePrompt.rpcId === rawId) {
        const finished = this.activePrompt;
        this.activePrompt = null;
        this.clearCancelTimer();

        if (msg.error) {
          finished.onEvent({
            type: 'notice',
            level: 'error',
            message: `Lỗi từ agy: ${JSON.stringify(msg.error)}`,
          });
          finished.onEvent({ type: 'turn_ended', stopReason: 'error' });
          finished.resolve('error');
          this.markPromptSettled();
          return;
        }

        const result = (msg.result ?? {}) as Record<string, unknown>;
        const usageEv = parseAcpUsage(result);
        if (usageEv) {
          finished.onEvent(usageEv);
        }
        const rawStop =
          typeof result.stopReason === 'string' ? result.stopReason : 'end_turn';
        const stopReason: PendingPrompt['resolve'] extends (v: infer T) => void ? T : never =
          finished.cancelledByUser || rawStop === 'cancelled'
            ? 'cancelled'
            : rawStop === 'max_tokens'
              ? 'max_tokens'
              : rawStop === 'error' || rawStop === 'refusal'
                ? 'error'
                : 'end_turn';

        finished.onEvent({ type: 'turn_ended', stopReason });
        finished.resolve(stopReason);
        this.markPromptSettled();
      }
    }
  }

  private waitRpcResponse(
    rpcId: number,
    timeoutMs: number,
    label: string,
  ): Promise<Record<string, unknown>> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pendingRpcWaiters.delete(rpcId);
        reject(new Error(`Quá thời gian chờ \`agy\` phản hồi \`${label}\`.`));
      }, timeoutMs);

      this.pendingRpcWaiters.set(rpcId, {
        resolve: msg => {
          clearTimeout(timer);
          resolve(msg);
        },
        reject: err => {
          clearTimeout(timer);
          reject(err);
        },
      });
    });
  }

  async setModel(modelId: string): Promise<boolean> {
    const clean = modelId.trim();
    if (!clean || this.closed) return false;
    if (this.model === clean) return true;
    const rpcId = this.nextRpcId++;
    await this.writeRpc({
      jsonrpc: '2.0',
      id: rpcId,
      method: 'session/set_model',
      params: {
        sessionId: this.acpSessionId,
        modelId: clean,
      },
    });
    const resp = await this.waitRpcResponse(rpcId, 15_000, 'session/set_model');
    if (resp.error) {
      return false;
    }
    this.model = clean;
    return true;
  }

  private async writeRpc(payload: Record<string, unknown>): Promise<void> {
    if (this.closed || !this.child.stdin.writable) {
      throw new Error('Luồng stdin của tiến trình agy đã đóng.');
    }
    const line = `${JSON.stringify(payload)}\n`;
    await new Promise<void>((resolve, reject) => {
      this.child.stdin.write(line, 'utf8', err => {
        if (err) reject(err);
        else resolve();
      });
    });
  }

  private markPromptSettled(): void {
    const res = this.resolveActivePromptDone;
    this.resolveActivePromptDone = null;
    this.activePromptDone = null;
    res?.();
  }

  private clearCancelTimer(): void {
    if (this.cancelTimer) {
      clearTimeout(this.cancelTimer);
      this.cancelTimer = null;
    }
  }

  isBusy(): boolean {
    return this.activePrompt !== null;
  }

  isClosed(): boolean {
    return this.closed;
  }

  async prompt(
    text: string,
    onEvent: (ev: AgentStreamEvent) => void,
  ): Promise<'end_turn' | 'cancelled' | 'max_tokens' | 'error'> {
    if (this.closed) {
      throw new Error('Phiên agy đã đóng.');
    }
    if (this.activePrompt) {
      throw new Error('Lượt trước chưa kết thúc; hãy đợi xong hoặc bấm Dừng.');
    }

    this.activePromptDone = new Promise<void>(r => {
      this.resolveActivePromptDone = r;
    });

    const rpcId = this.nextRpcId++;
    return new Promise((resolve, reject) => {
      this.activePrompt = {
        rpcId,
        cancelledByUser: false,
        emittedTurnUsage: false,
        onEvent,
        resolve,
        reject,
      };
      this.writeRpc({
        jsonrpc: '2.0',
        id: rpcId,
        method: 'session/prompt',
        params: {
          sessionId: this.acpSessionId,
          prompt: [{ type: 'text', text }],
        },
      }).catch(err => {
        if (this.activePrompt?.rpcId === rpcId) {
          this.activePrompt = null;
        }
        this.markPromptSettled();
        reject(err instanceof Error ? err : new Error(String(err)));
      });
    });
  }

  async cancel(): Promise<void> {
    if (this.closed || !this.activePrompt) return;
    this.activePrompt.cancelledByUser = true;
    this.clearCancelTimer();
    this.cancelTimer = setTimeout(() => {
      const pending = this.activePrompt;
      this.activePrompt = null;
      if (pending) {
        pending.onEvent({
          type: 'notice',
          level: 'warn',
          message: 'Quá hạn dừng lượt; đóng tiến trình agy để khôi phục an toàn.',
        });
        pending.onEvent({ type: 'turn_ended', stopReason: 'cancelled' });
        pending.resolve('cancelled');
      }
      this.markPromptSettled();
      this.close().catch(() => {});
    }, CANCEL_TIMEOUT_MS);

    await this.writeRpc({
      jsonrpc: '2.0',
      method: 'session/cancel',
      params: { sessionId: this.acpSessionId },
    }).catch(() => {});
  }

  async cancelAndWait(): Promise<void> {
    const donePromise = this.activePromptDone;
    if (!this.activePrompt && !donePromise) return;
    await this.cancel();
    if (donePromise) {
      await Promise.race([
        donePromise,
        new Promise<void>(r => setTimeout(r, CANCEL_TIMEOUT_MS + 1500)),
      ]);
    }
    if (this.activePrompt) {
      this.activePrompt = null;
      this.markPromptSettled();
    }
  }

  async close(): Promise<void> {
    if (this.closed) {
      await removeDirWithRetries(this.sessionDir);
      return;
    }
    this.closed = true;
    this.clearCancelTimer();
    try {
      this.rl.close();
    } catch {
      // Ignore
    }
    try {
      this.child.stdin.end();
    } catch {
      // Ignore
    }
    try {
      this.child.kill();
    } catch {
      // Ignore
    }
    await removeDirWithRetries(this.sessionDir);
  }
}
