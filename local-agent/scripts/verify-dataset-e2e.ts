/**
 * Kiểm thử End-to-End kho dữ liệu 38,58 GB thực tế (Cách A) kết hợp `agy.exe` ACP:
 * 1. Kiểm tra tự động nhận diện thư mục `../tuvi-dataset` (60/60 tệp Hoa Giáp).
 * 2. Đo tốc độ quét lạnh (Cách A dừng sớm) + bảo toàn shard gốc + đọc ấm < 50 ms.
 * 3. Chạy thật `runTabReading` với `agy.exe` (tra dataset + dịch tiếng Việt + cache đĩa).
 *
 * Chạy: npx tsx local-agent/scripts/verify-dataset-e2e.ts
 */
import assert from 'node:assert/strict';
import { existsSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { closeBridgeServer } from '../../lib/local-agent/bridge-server';
import { makeChartKey, readCachedTab } from '../../lib/local-agent/cache';
import { runTabReading, shutdownAllSessions } from '../../lib/local-agent/session-manager';
import type { ChartRecord } from '../../lib/local-dataset/answer';
import { lookupDay } from '../../lib/local-dataset/calendar';
import { CHARTS_DIR, DATA_DIR, getDatasetStatus } from '../../lib/local-dataset/paths';
import { getChartLine, shardInfo } from '../../lib/local-dataset/store';
import { generateChart } from '../../lib/ziwei/algorithm';

async function main() {
  delete process.env.TUVI_DATASET_NO_DOWNLOAD;

  try {
    console.log('1) Kiểm tra nhận diện kho dữ liệu ngoài Git...');
    const status = getDatasetStatus();
    console.log('  Dataset status:', status);
    const expectedDir = path.resolve(process.cwd(), '..', 'tuvi-dataset');
    assert.equal(status.dataDir, expectedDir, `Kỳ vọng DATA_DIR=${expectedDir}, nhận=${status.dataDir}`);
    assert.equal(status.exists, true);
    assert.equal(status.hasManifest, true);
    assert.equal(status.hasCalendar, true);
    assert.equal(status.downloadedShards, 60, `Kỳ vọng 60/60 shards, nhận=${status.downloadedShards}`);
    console.log('✓ Kho dữ liệu 60/60 năm hợp lệ tại:', status.dataDir);

    console.log('2) Kiểm tra tra cứu Cách A (dừng stream sớm, giữ nguyên shard gốc)...');
    const day = await lookupDay(1985, 7, 4);
    assert.ok(day, 'lookupDay(1985, 7, 4) phải có kết quả');
    assert.equal(day.jz, 1);
    const key = `${day.k}-10-male`;
    const info = await shardInfo(day.jz);
    const shardPath = path.join(DATA_DIR, info.file);
    assert.ok(existsSync(shardPath), `Thiếu shard ${shardPath}`);
    const origShardSize = statSync(shardPath).size;

    const t0 = Date.now();
    const line = await getChartLine(day.jz, key, msg => console.log('  [store]', msg));
    const coldMs = Date.now() - t0;
    assert.ok(line, `Không tìm thấy lá số ${key}`);
    const rec = JSON.parse(line) as ChartRecord;
    assert.equal(rec.k, key);
    assert.ok(rec.natal.overview.length > 50, 'natal.overview rỗng');
    assert.ok(rec.daxian.length > 0, 'daxian rỗng');
    assert.ok(rec.liunian.length > 0, 'liunian rỗng');

    // Xác minh bất biến Cách A: không xóa shard gốc, chỉ cache đúng lá số đã tra
    assert.equal(existsSync(shardPath), true, 'Shard gốc bị xóa trái với Cách A');
    assert.equal(statSync(shardPath).size, origShardSize, 'Kích thước shard gốc bị thay đổi');

    const jzDir = path.join(CHARTS_DIR, String(day.jz).padStart(2, '0'));
    const chartFile = path.join(jzDir, `${key}.json.zst`);
    assert.equal(existsSync(chartFile), true, `Thiếu cache lẻ ${chartFile}`);
    const chartFileSize = statSync(chartFile).size;
    assert.ok(chartFileSize < 2 * 1024 * 1024, `Tệp cache lẻ quá lớn: ${chartFileSize}`);

    const cachedFilesInJz = readdirSync(jzDir).filter(f => f.endsWith('.json.zst')).length;
    assert.ok(cachedFilesInJz < 50, `Không được tách cả 8.640 tệp (đếm được ${cachedFilesInJz})`);

    const t1 = Date.now();
    const lineWarm = await getChartLine(day.jz, key);
    const warmMs = Date.now() - t1;
    assert.equal(lineWarm, line);
    assert.ok(warmMs < 50, `Đọc lại từ cache lẻ quá chậm: ${warmMs} ms`);
    console.log(
      `✓ Cách A đạt: quét lạnh ${coldMs} ms | đọc lại ${warmMs} ms | cache lẻ ${(chartFileSize / 1024).toFixed(1)} KB | số tệp trong charts/01: ${cachedFilesInJz} | shard gốc ${(origShardSize / 1024 / 1024).toFixed(1)} MB nguyên vẹn`,
    );

    console.log('3) Kiểm tra luồng thật agy.exe + dataset + dịch tiếng Việt + cache đĩa...');
    const chart = generateChart({
      year: 1985,
      month: 7,
      day: 4,
      hour: 10,
      gender: 'male',
    });
    const chartKey = makeChartKey(chart);

    const toolsCalled = new Set<string>();
    const rawSources: string[] = [];
    const notices: string[] = [];
    let textVi = '';
    let stopReason = '';

    const t2 = Date.now();
    await runTabReading({
      chart,
      tabKey: 'overview',
      topic: 'overview',
      forceRefresh: true,
      onEvent: ev => {
        if (ev.type === 'tool_call') toolsCalled.add(ev.tool);
        else if (ev.type === 'raw_source') rawSources.push(ev.textZh);
        else if (ev.type === 'agent_text') textVi += ev.text;
        else if (ev.type === 'turn_ended') stopReason = ev.stopReason;
        else if (ev.type === 'notice') notices.push(`${ev.level}: ${ev.message}`);
      },
    });
    const agyMs = Date.now() - t2;

    const rawZhLen = rawSources.join('').length;
    console.log('  Tools đã gọi:', Array.from(toolsCalled));
    console.log('  Stop reason:', stopReason);
    console.log(`  Độ dài nguyên văn dataset (raw_source): ${rawZhLen} ký tự`);
    console.log(`  Thời gian agy sinh tab Mệnh cách: ${agyMs} ms (${textVi.length} ký tự tiếng Việt)`);
    if (notices.length > 0) console.log('  Notices:', notices);
    console.log('  Trích đoạn tiếng Việt:\n' + textVi.trim().slice(0, 500));

    assert.equal(stopReason, 'end_turn', `Kỳ vọng end_turn, nhận=${stopReason}`);
    assert.ok(toolsCalled.has('tuvi_get_chart_structure'), 'Thiếu tool tuvi_get_chart_structure');
    assert.ok(toolsCalled.has('tuvi_get_dataset_reading'), 'Thiếu tool tuvi_get_dataset_reading');
    assert.ok(rawZhLen > 200, `raw_source quá ngắn (${rawZhLen})`);
    assert.ok(textVi.length > 300, `Bản dịch tiếng Việt quá ngắn (${textVi.length})`);
    assert.match(textVi, /\*\*【.+?】\*\*|【.+?】/, 'Thiếu đề mục 【...】');
    assert.match(textVi, /Mệnh|Thiên Cơ|Thái Âm/, 'Thiếu thuật ngữ Tử Vi tiếng Việt');

    const diskEntry = readCachedTab(chartKey, 'overview');
    assert.ok(diskEntry, 'Chưa ghi được cache đĩa local-data/vi-cache');
    assert.ok(diskEntry.rawDatasetZh && diskEntry.rawDatasetZh.length > 200, 'Cache đĩa thiếu rawDatasetZh');

    let cachedHit = false;
    let cachedText = '';
    const t3 = Date.now();
    await runTabReading({
      chart,
      tabKey: 'overview',
      topic: 'overview',
      forceRefresh: false,
      onEvent: ev => {
        if (ev.type === 'agent_text') cachedText += ev.text;
        else if (ev.type === 'turn_ended') cachedHit = Boolean(ev.fromCache);
      },
    });
    const tabWarmMs = Date.now() - t3;
    assert.equal(cachedHit, true, 'Lần đọc thứ 2 phải trả từ cache đĩa (fromCache=true)');
    assert.equal(cachedText, textVi.trim(), 'Nội dung cache phải khớp bản vừa sinh');
    assert.ok(tabWarmMs < 50, `Đọc tab từ cache đĩa quá chậm: ${tabWarmMs} ms`);
    console.log(`✓ Tab cache đạt: đọc lại tức thì ${tabWarmMs} ms (fromCache=true)`);
  } finally {
    await shutdownAllSessions();
    await closeBridgeServer();
  }
}

main().catch(err => {
  console.error('✗ E2E dataset verification thất bại:', err);
  process.exit(1);
});
