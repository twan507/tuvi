/**
 * Kiểu dữ liệu dùng chung cho lớp agent `agy` ACP v1, cache đĩa và SSE stream.
 */
import type { BirthInfo } from '../ziwei/types';

export const TOPIC_KEYS = [
  'overview',
  'love',
  'career',
  'wealth',
  'health',
  'personality',
] as const;

export type TopicKey = (typeof TOPIC_KEYS)[number];

export const TOPIC_LABELS_VI: Record<TopicKey, string> = {
  overview: 'Mệnh cách',
  love: 'Tình cảm',
  career: 'Sự nghiệp',
  wealth: 'Tài lộc',
  health: 'Sức khỏe',
  personality: 'Tính cách',
};

export type DynamicFocus =
  | {
      kind: 'palace';
      palaceBranch: number;
      palaceName: string;
    }
  | {
      kind: 'sihua';
      starName: string;
      siHua: string;
      view: 'mingpan' | 'daxian' | 'liunian';
    };

export type ToolStatus = 'pending' | 'running' | 'completed' | 'failed' | 'denied';

export interface AgyModelOption {
  modelId: string;
  name: string;
}

export type AgentStreamEvent =
  | {
      type: 'session_started';
      sessionId: string;
      model?: string;
      availableModels?: AgyModelOption[];
      agentVersion?: string;
    }
  | {
      type: 'status';
      stage: string;
      message: string;
    }
  | {
      type: 'tool_call';
      toolCallId: string;
      tool: string;
      titleVi: string;
      status: ToolStatus;
      input?: unknown;
    }
  | {
      type: 'tool_call_update';
      toolCallId: string;
      status: ToolStatus;
      outputPreview?: string;
    }
  | {
      type: 'agent_thought';
      text: string;
    }
  | {
      type: 'agent_text';
      text: string;
    }
  | {
      type: 'replace_text';
      text: string;
    }
  | {
      type: 'raw_source';
      sourceLabel: string;
      textZh: string;
    }
  | {
      type: 'usage';
      inputTokens: number;
      outputTokens: number;
      cachedInputTokens?: number;
      totalTokens?: number;
    }
  | {
      type: 'turn_ended';
      stopReason: 'end_turn' | 'cancelled' | 'max_tokens' | 'error';
      fromCache?: boolean;
    }
  | {
      type: 'notice';
      level: 'info' | 'warn' | 'error';
      message: string;
    };

export interface CachedTabEntry {
  tabKey: string;
  labelVi: string;
  contentVi: string;
  rawDatasetZh?: string;
  sources?: string[];
  modelId?: string;
  year?: number;
  daxianIndex?: number;
  updatedAt: string;
}

export interface PersistedChatMessage {
  role: 'user' | 'assistant';
  text: string;
  modelId?: string;
  createdAt: string;
}

export interface PersistedChatThread {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: PersistedChatMessage[];
}

export interface ChartHistorySummary {
  chartKey: string;
  birthInfo: BirthInfo;
  name?: string;
  wuxingJuName?: string;
  yinYangGender?: string;
  mingGongBranch?: number;
  tabCount: number;
  tabLabels: string[];
  chatThreadCount: number;
  updatedAt: string;
}

export interface ChartViCache {
  chartKey: string;
  updatedAt: string;
  birthInfo?: BirthInfo;
  chartSummary?: {
    wuxingJuName?: string;
    yinYangGender?: string;
    mingGongBranch?: number;
  };
  tabs: Record<string, CachedTabEntry>;
  chatThreads?: PersistedChatThread[];
}
