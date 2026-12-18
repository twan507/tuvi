/**
 * Chính sách kiểm soát quyền fail-closed cho `agy` ACP `session/request_permission`
 * (port từ `alo247-core/src/agent/policy.rs`).
 */
import path from 'node:path';
import { canonicalizeBestEffort, isPathInsideRoot, normalizeForPrefixCompare } from './isolation';

export const ALLOWED_TUVI_TOOLS = [
  'tuvi_get_chart_structure',
  'tuvi_get_dataset_reading',
  'tuvi_search_nishi_notes',
  'tuvi_search_classics',
  'tuvi_get_heming_knowledge',
  'tuvi_get_vi_glossary',
  'tuvi_get_cached_readings',
] as const;

export type AllowedTuviTool = (typeof ALLOWED_TUVI_TOOLS)[number];

const ALLOWED_TOOL_SET = new Set<string>(ALLOWED_TUVI_TOOLS);

export const TOOL_LABELS_VI: Record<string, string> = {
  tuvi_get_chart_structure: 'Đọc cấu trúc lá số & cách cục',
  tuvi_get_dataset_reading: 'Tra luận giải bộ 518.400 lá số',
  tuvi_search_nishi_notes: 'Tra ghi chép bài giảng Thiên Kỷ',
  tuvi_search_classics: 'Tra nguyên văn cổ thư Tử Vi',
  tuvi_get_heming_knowledge: 'Tra tri thức hợp lá số & Phu Thê',
  tuvi_get_vi_glossary: 'Tra bảng thuật ngữ Hán–Việt chuẩn',
  tuvi_get_cached_readings: 'Đọc lại các tab đã luận giải',
};

export type ClassifiedKind =
  | 'tuvi'
  | 'read'
  | 'edit'
  | 'execute'
  | 'fetch'
  | 'mcp_other'
  | 'other';

export interface ClassifiedToolCall {
  kind: ClassifiedKind;
  server?: string;
  tool?: string;
  titleVi: string;
  input?: unknown;
  readPath?: string;
}

export type PolicyDecision =
  | { decision: 'allow'; reasonVi: string }
  | { decision: 'deny'; reasonVi: string };

function asRecord(v: unknown): Record<string, unknown> | null {
  return v && typeof v === 'object' && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : null;
}

function asString(v: unknown): string | undefined {
  if (typeof v !== 'string') return undefined;
  const t = v.trim();
  return t.length > 0 ? t : undefined;
}

function stripLeadingSlashBeforeDrive(raw: string): string {
  if (/^\/[a-zA-Z]:/.test(raw)) {
    return raw.slice(1);
  }
  return raw;
}

function extractReadPath(
  input: Record<string, unknown> | null,
  locations: unknown[],
): string | undefined {
  if (input) {
    for (const key of ['Path', 'path', 'file_path', 'TargetFile', 'FilePath']) {
      const raw = asString(input[key]);
      if (raw) return stripLeadingSlashBeforeDrive(raw);
    }
  }
  for (const loc of locations) {
    const locObj = asRecord(loc);
    const raw = asString(locObj?.path);
    if (raw) return stripLeadingSlashBeforeDrive(raw);
  }
  return undefined;
}

export function resolveToolTitleVi(
  kind: ClassifiedKind,
  server?: string,
  tool?: string,
): string {
  if (kind === 'tuvi' && tool && tool in TOOL_LABELS_VI) {
    return TOOL_LABELS_VI[tool];
  }
  if (kind === 'read') return 'Đọc mô tả công cụ nội bộ';
  if (kind === 'edit') return 'Ghi / sửa tệp (bị chặn)';
  if (kind === 'execute') return 'Chạy lệnh hệ thống (bị chặn)';
  if (kind === 'fetch') return 'Truy cập mạng ngoài (bị chặn)';
  if (kind === 'mcp_other') {
    return `Công cụ MCP ngoài (${server ?? 'không rõ'}/${tool ?? 'không rõ'})`;
  }
  return tool ? `Công cụ khác (${tool})` : 'Công cụ khác';
}

export function classifyAcpTool(toolCall: unknown): ClassifiedToolCall {
  const obj = asRecord(toolCall) ?? {};
  const name = asString(obj.name) ?? '';
  const acpKind = asString(obj.kind) ?? '';
  const rawInputObj = asRecord(obj.rawInput) ?? asRecord(obj.args);
  const locations = Array.isArray(obj.locations) ? obj.locations : [];

  if (name === 'call_mcp_tool') {
    const server = asString(rawInputObj?.ServerName);
    const tool = asString(rawInputObj?.ToolName);
    const args = rawInputObj?.Arguments ?? rawInputObj ?? undefined;
    const kind: ClassifiedKind = server === 'tuvi' ? 'tuvi' : 'mcp_other';
    return {
      kind,
      server,
      tool,
      titleVi: resolveToolTitleVi(kind, server, tool),
      input: args,
    };
  }

  let kind: ClassifiedKind;
  if (
    [
      'read_file',
      'view_file',
      'view_file_outline',
      'view_code_item',
      'list_dir',
      'find_by_name',
      'grep_search',
    ].includes(name)
  ) {
    kind = 'read';
  } else if (
    ['write_file', 'edit_file', 'replace_file_content', 'multi_replace_file_content'].includes(name)
  ) {
    kind = 'edit';
  } else if (
    ['run_command', 'send_command_input', 'command_status', 'bash', 'powershell'].includes(name)
  ) {
    kind = 'execute';
  } else if (
    ['read_url', 'read_url_content', 'execute_url', 'search_web', 'fetch_url'].includes(name)
  ) {
    kind = 'fetch';
  } else if (acpKind === 'read' || acpKind === 'search') {
    kind = 'read';
  } else if (acpKind === 'edit' || acpKind === 'delete' || acpKind === 'move') {
    kind = 'edit';
  } else if (acpKind === 'execute') {
    kind = 'execute';
  } else if (acpKind === 'fetch') {
    kind = 'fetch';
  } else {
    kind = 'other';
  }

  const readPath = kind === 'read' ? extractReadPath(rawInputObj, locations) : undefined;
  return {
    kind,
    tool: name || undefined,
    titleVi: resolveToolTitleVi(kind, undefined, name || undefined),
    input: rawInputObj ?? undefined,
    readPath,
  };
}

function touchesSensitiveSecretPath(targetPath: string): boolean {
  const norm = normalizeForPrefixCompare(targetPath);
  const fileName = path.basename(norm);

  if (
    fileName === '.env' ||
    fileName.startsWith('.env.') ||
    fileName === 'session.json' ||
    fileName.endsWith('_session.json') ||
    fileName === 'device.json' ||
    fileName === 'ipc.token' ||
    fileName === 'credentials.json' ||
    fileName.endsWith('.key') ||
    fileName.endsWith('.token') ||
    fileName.endsWith('.db') ||
    fileName.endsWith('.db-wal') ||
    fileName.endsWith('.db-shm')
  ) {
    return true;
  }

  for (const forbidden of [
    '\\.gemini\\',
    '\\.claude\\',
    '\\alo247\\',
    '\\kho-zalo\\',
  ]) {
    if (norm.includes(forbidden)) return true;
  }
  return false;
}

export function evaluatePermission(
  call: ClassifiedToolCall,
  safeReadRoots: string[],
  blockedRoots: string[] = [],
): PolicyDecision {
  switch (call.kind) {
    case 'tuvi': {
      if (call.server !== 'tuvi') {
        return {
          decision: 'deny',
          reasonVi: 'Phiên cô lập chỉ cho phép máy chủ MCP `tuvi`.',
        };
      }
      if (!call.tool || !ALLOWED_TOOL_SET.has(call.tool)) {
        return {
          decision: 'deny',
          reasonVi: `Công cụ \`${call.tool ?? 'không rõ'}\` không nằm trong 7 công cụ chỉ đọc của \`tuvi\`.`,
        };
      }
      return {
        decision: 'allow',
        reasonVi: `Cho phép công cụ chỉ đọc \`${call.tool}\`.`,
      };
    }

    case 'read': {
      if (!call.readPath) {
        return {
          decision: 'deny',
          reasonVi: 'Từ chối đọc tệp do không xác định được đường dẫn an toàn.',
        };
      }
      if (touchesSensitiveSecretPath(call.readPath)) {
        return {
          decision: 'deny',
          reasonVi: 'Chặn đọc tệp cấu hình bí mật, token hoặc CSDL cá nhân.',
        };
      }
      const canon = canonicalizeBestEffort(call.readPath);
      if (
        touchesSensitiveSecretPath(canon) ||
        blockedRoots.some(root => isPathInsideRoot(canon, root))
      ) {
        return {
          decision: 'deny',
          reasonVi: 'Chặn đọc đường dẫn ngoài phạm vi phiên Tử Vi.',
        };
      }
      if (safeReadRoots.some(root => isPathInsideRoot(canon, root))) {
        return {
          decision: 'allow',
          reasonVi: 'Cho phép đọc schema công cụ trong thư mục phiên cô lập.',
        };
      }
      return {
        decision: 'deny',
        reasonVi: 'Phiên bị cô lập: chỉ cho phép đọc schema MCP trong phiên hiện tại.',
      };
    }

    case 'edit':
      return {
        decision: 'deny',
        reasonVi: 'Chặn mọi thao tác ghi hoặc sửa tệp trong phiên AI.',
      };
    case 'execute':
      return {
        decision: 'deny',
        reasonVi: 'Chặn mọi thao tác chạy lệnh hệ thống trong phiên AI.',
      };
    case 'fetch':
      return {
        decision: 'deny',
        reasonVi: 'Chặn truy cập URL hoặc tìm kiếm mạng ngoài trong phiên AI.',
      };
    case 'mcp_other':
      return {
        decision: 'deny',
        reasonVi: `Chặn máy chủ MCP ngoài \`${call.server ?? 'không rõ'}\`.`,
      };
    default:
      return {
        decision: 'deny',
        reasonVi: `Chặn công cụ không được phép \`${call.tool ?? 'không rõ'}\`.`,
      };
  }
}
