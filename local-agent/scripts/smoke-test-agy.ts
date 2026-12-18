/**
 * Smoke test kiểm chứng:
 * 1. Chính sách cô lập `isolation.ts` & fail-closed `policy.ts`.
 * 2. Chạy thật `agy.exe acp` kết nối MCP server `tuvi`, tự gọi tool chỉ đọc và
 *    trả về đoạn luận giải tiếng Việt chuẩn thuật ngữ.
 *
 * Chạy: npx tsx local-agent/scripts/smoke-test-agy.ts
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { closeBridgeServer } from '../../lib/local-agent/bridge-server';
import {
  ensureIsolatedAgyProfile,
  findAgyExecutable,
  getAgyProfileDir,
  isPathInsideTempDir,
  validateSessionCwd,
} from '../../lib/local-agent/isolation';
import { classifyAcpTool, evaluatePermission } from '../../lib/local-agent/policy';
import { runChatTurn, shutdownAllSessions } from '../../lib/local-agent/session-manager';
import { generateChart } from '../../lib/ziwei/algorithm';

function testIsolationAndPolicy() {
  console.log('1) Kiểm tra cô lập thư mục & policy fail-closed...');

  const tempCandidate = path.join(os.tmpdir(), 'tuvi-should-block');
  assert.equal(isPathInsideTempDir(tempCandidate), true);
  assert.throws(() => validateSessionCwd(tempCandidate));

  const safeSessionDir = path.join(process.cwd(), 'local-data', 'agent-sessions', 'smoke-check');
  assert.equal(isPathInsideTempDir(safeSessionDir), false);
  assert.doesNotThrow(() => validateSessionCwd(safeSessionDir));

  const profileDir = ensureIsolatedAgyProfile(process.cwd());
  const settings = JSON.parse(
    readFileSync(path.join(profileDir, 'antigravity-cli', 'settings.json'), 'utf8'),
  ) as { permissions?: { deny?: string[] } };
  assert.ok(settings.permissions?.deny?.includes('write_file(*)'));
  assert.ok(settings.permissions?.deny?.includes('command(*)'));
  assert.ok(settings.permissions?.deny?.includes('read_url(*)'));

  const schemaDir = path.join(getAgyProfileDir(), 'antigravity-cli', 'mcp', 'tuvi');
  const safeRoots = [safeSessionDir, schemaDir];

  // Cho phép MCP server "tuvi"
  const allowTuvi = evaluatePermission(
    classifyAcpTool({
      name: 'call_mcp_tool',
      rawInput: { ServerName: 'tuvi', ToolName: 'tuvi_get_chart_structure', Arguments: {} },
    }),
    safeRoots,
  );
  assert.equal(allowTuvi.decision, 'allow');

  // Cho phép đọc schema trong profile cô lập (kể cả dạng /E:/...)
  const drivePrefixed = `/${path.join(schemaDir, 'tuvi_get_chart_structure.json').replace(/\\/g, '/')}`;
  const allowSchemaRead = evaluatePermission(
    classifyAcpTool({
      name: 'read_file',
      locations: [{ path: drivePrefixed }],
    }),
    safeRoots,
  );
  assert.equal(allowSchemaRead.decision, 'allow');

  // Chặn MCP ngoài ("alo247")
  const denyAlo247 = evaluatePermission(
    classifyAcpTool({
      name: 'call_mcp_tool',
      rawInput: { ServerName: 'alo247', ToolName: 'zalo_status', Arguments: {} },
    }),
    safeRoots,
  );
  assert.equal(denyAlo247.decision, 'deny');

  // Chặn write_file, run_command, read_url, đọc .env
  assert.equal(
    evaluatePermission(classifyAcpTool({ name: 'write_file', rawInput: { Path: safeSessionDir } }), safeRoots).decision,
    'deny',
  );
  assert.equal(
    evaluatePermission(classifyAcpTool({ name: 'run_command', rawInput: { CommandLine: 'dir' } }), safeRoots).decision,
    'deny',
  );
  assert.equal(
    evaluatePermission(classifyAcpTool({ name: 'read_url', rawInput: { Url: 'https://example.com' } }), safeRoots).decision,
    'deny',
  );
  assert.equal(
    evaluatePermission(
      classifyAcpTool({ name: 'read_file', rawInput: { Path: path.join(process.cwd(), '.env') } }),
      safeRoots,
    ).decision,
    'deny',
  );

  console.log('✓ Cô lập & policy fail-closed đạt 100%.');
}

async function testLiveAgyAcp() {
  const agy = findAgyExecutable();
  assert.ok(agy, 'Không tìm thấy agy.exe trên máy');
  console.log(`2) Kiểm tra thực tế agy ACP (${agy})...`);

  process.env.TUVI_DATASET_NO_DOWNLOAD = '1';
  const chart = generateChart({
    year: 1985,
    month: 7,
    day: 4,
    hour: 10,
    gender: 'male',
  });

  const toolsCalled = new Set<string>();
  let textOut = '';
  let stopReason = '';
  const notices: string[] = [];

  await runChatTurn({
    chart,
    reset: true,
    allowDatasetDownload: false,
    message:
      'Hãy gọi công cụ `tuvi_get_chart_structure` và `tuvi_get_vi_glossary`, sau đó tóm tắt ngắn gọn trong 4 câu bằng tiếng Việt cung Mệnh của lá số này có chính tinh gì, độ sáng ra sao.',
    onEvent: ev => {
      if (ev.type === 'tool_call') {
        toolsCalled.add(ev.tool);
      } else if (ev.type === 'agent_text') {
        textOut += ev.text;
      } else if (ev.type === 'turn_ended') {
        stopReason = ev.stopReason;
      } else if (ev.type === 'notice') {
        notices.push(`${ev.level}: ${ev.message}`);
      }
    },
  });

  console.log('Tools đã gọi:', Array.from(toolsCalled));
  console.log('Stop reason:', stopReason);
  console.log('Trả lời mẫu:\n' + textOut.trim().slice(0, 600));
  if (notices.length > 0) console.log('Notices:', notices);

  assert.equal(stopReason, 'end_turn', `Kỳ vọng end_turn, nhận: ${stopReason}`);
  assert.ok(toolsCalled.has('tuvi_get_chart_structure'), 'agy phải gọi tuvi_get_chart_structure');
  assert.ok(textOut.trim().length > 40, 'agy phải trả nội dung tiếng Việt');
  assert.match(textOut, /Mệnh|mệnh/, 'Nội dung trả lời phải dùng thuật ngữ tiếng Việt');
  console.log('✓ Live agy ACP + MCP tool calling thành công.');
}

async function main() {
  try {
    testIsolationAndPolicy();
    await testLiveAgyAcp();
  } finally {
    await shutdownAllSessions();
    await closeBridgeServer();
  }
}

main().catch(err => {
  console.error('✗ Smoke test thất bại:', err);
  process.exit(1);
});
