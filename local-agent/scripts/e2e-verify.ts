/**
 * Kiểm thử E2E thực tế cho backend `agy` ACP:
 * 1. Đọc danh sách model thật từ `agy acp` (`getAvailableModels`).
 * 2. Chạy tab `overview` với `modelId: 'gemini-4-carbon-low'` + `TUVI_SYSTEM_PROMPT`
 *    + bước hậu kiểm `finalizePureVietnamese`, khẳng định 0 chữ Hán / 0 dấu câu CJK.
 * 3. Chạy câu hỏi chat nối tiếp với cùng `modelId`, khẳng định 0 chữ Hán / 0 dấu câu CJK.
 */
import assert from 'node:assert/strict';
import { generateChart } from '../../lib/ziwei/algorithm';
import {
  getAvailableModels,
  runChatTurn,
  runTabReading,
  shutdownAllSessions,
} from '../../lib/local-agent/session-manager';
import { CJK_PUNCT_RE, findChineseSegments } from '../../lib/local-agent/text-purity';

async function main() {
  const startMs = Date.now();
  console.log('1) Checking getAvailableModels()...');
  const modelsInfo = await getAvailableModels(true);
  console.log('Models:', modelsInfo.availableModels.map(m => `${m.modelId} (${m.name})`));
  assert.ok(modelsInfo.availableModels.length >= 1, 'Expected >= 1 available agy model');
  assert.ok(modelsInfo.defaultModelId, 'Expected defaultModelId');

  const targetModel =
    modelsInfo.availableModels.find(m => m.modelId === 'gemini-4-carbon-low')?.modelId ??
    modelsInfo.availableModels[0].modelId;
  console.log('Using target model:', targetModel);

  const chart = generateChart({
    year: 1994,
    month: 9,
    day: 20,
    hour: 5,
    gender: 'female',
    name: 'Kiểm Thử E2E',
  });

  console.log('2) Running live tab reading (overview)...');
  let tabText = '';
  let tabModel: string | undefined;
  let tabStop = '';
  const tabStatuses: string[] = [];

  await runTabReading({
    chart,
    tabKey: 'overview',
    topic: 'overview',
    modelId: targetModel,
    forceRefresh: true,
    onEvent: ev => {
      if (ev.type === 'session_started') tabModel = ev.model;
      else if (ev.type === 'status') tabStatuses.push(ev.message);
      else if (ev.type === 'agent_text') tabText += ev.text;
      else if (ev.type === 'replace_text') tabText = ev.text;
      else if (ev.type === 'turn_ended') tabStop = ev.stopReason;
    },
  });

  console.log('Tab model used:', tabModel, 'stop:', tabStop, 'len:', tabText.length);
  assert.equal(tabStop, 'end_turn');
  assert.equal(tabModel, targetModel, 'Expected session model to match requested modelId');
  assert.ok(tabText.trim().length > 200, 'Expected substantial Vietnamese reading');

  for (const s of tabStatuses) {
    assert.deepEqual(findChineseSegments(s), [], `Leaked Hanzi in status: ${s}`);
  }
  const tabHanzi = findChineseSegments(tabText);
  assert.deepEqual(tabHanzi, [], `Expected 0 Chinese chars in tab reading, found: ${tabHanzi.join(', ')}`);
  assert.equal(CJK_PUNCT_RE.test(tabText), false, 'Expected 0 CJK punctuation in tab reading');

  console.log('3) Running live follow-up chat turn...');
  let chatText = '';
  let chatModel: string | undefined;
  let chatStop = '';

  await runChatTurn({
    chart,
    message: 'Đại hạn hiện tại của lá số này cần lưu ý điều gì nhất? Trả lời ngắn gọn 3 ý.',
    modelId: targetModel,
    reset: true,
    onEvent: ev => {
      if (ev.type === 'session_started') chatModel = ev.model;
      else if (ev.type === 'agent_text') chatText += ev.text;
      else if (ev.type === 'replace_text') chatText = ev.text;
      else if (ev.type === 'turn_ended') chatStop = ev.stopReason;
    },
  });

  console.log('Chat model used:', chatModel, 'stop:', chatStop, 'len:', chatText.length);
  assert.equal(chatStop, 'end_turn');
  assert.equal(chatModel, targetModel);
  assert.ok(chatText.trim().length > 80, 'Expected substantial chat answer');

  const chatHanzi = findChineseSegments(chatText);
  assert.deepEqual(chatHanzi, [], `Expected 0 Chinese chars in chat answer, found: ${chatHanzi.join(', ')}`);
  assert.equal(CJK_PUNCT_RE.test(chatText), false, 'Expected 0 CJK punctuation in chat answer');

  await shutdownAllSessions();
  console.log(`ALL_E2E_BACKEND_PASSED in ${Math.round((Date.now() - startMs) / 1000)}s`);
}

main().catch(async err => {
  console.error('E2E_BACKEND_FAILED:', err);
  await shutdownAllSessions().catch(() => {});
  process.exit(1);
});
