'use client';
import { useState } from 'react';
import TuviChartWorkspace from '../../components/local-agent/TuviChartWorkspace';
import { generateChart } from '@/lib/ziwei/algorithm';
import type { BirthInfo, ZiweiChart } from '@/lib/ziwei/types';

/**
 * 命盘页 —— 开源版「排盘引擎 Demo」
 *
 * 这是一个最小可运行示例：用本仓库的排盘引擎 generateChart() 配合基础 UI
 * 组件，渲染一张完整紫微命盘 + 基础解读，并支持本命 / 大限 / 流年切换。
 */
export default function ChartPage() {
  const [chart, setChart] = useState<ZiweiChart | null>(null);

  return (
    <TuviChartWorkspace
      chart={chart}
      onReset={() => setChart(null)}
      onCreateChart={(info: BirthInfo) => setChart(generateChart(info))}
    />
  );
}
