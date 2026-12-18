import type { AgyModelOption } from '../../lib/local-agent/types';

export const EFFORT_ORDER = ['low', 'medium', 'high', 'xhigh', 'default'] as const;

export type EffortLevel = (typeof EFFORT_ORDER)[number];

export const EFFORT_LABELS_VI: Record<EffortLevel, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  xhigh: 'XHigh',
  default: 'Mặc định',
};

export interface ModelFamily {
  id: string;
  label: string;
  efforts: EffortLevel[];
  variants: Partial<Record<EffortLevel, string>>;
}

const EFFORT_ID_SUFFIX_RE = /^(.*?)-(low|medium|high|xhigh)$/i;
const EFFORT_NAME_SUFFIX_RE =
  /(?:\s*\((?:low|medium|high|xhigh|extra\s*high)\)|\s*[-–—·:]\s*(?:low|medium|high|xhigh|extra\s*high)|\s+(?:low|medium|high|xhigh))\s*$/i;

function humanizeFamilyId(familyId: string): string {
  return familyId
    .split(/[-_]+/)
    .filter(Boolean)
    .map(part => {
      const lower = part.toLowerCase();
      if (lower === 'gpt') return 'GPT';
      if (lower === 'pro') return 'Pro';
      if (/^\d+$/.test(part)) return part;
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(' ');
}

function parseModelOption(option: AgyModelOption): {
  familyId: string;
  familyLabel: string;
  effort: EffortLevel;
} {
  const idMatch = EFFORT_ID_SUFFIX_RE.exec(option.modelId.trim());
  const effort: EffortLevel = idMatch
    ? (idMatch[2].toLowerCase() as EffortLevel)
    : 'default';
  const familyId = idMatch ? idMatch[1] : option.modelId.trim();

  const rawName = (option.name || '').trim();
  const strippedName =
    effort !== 'default'
      ? rawName.replace(EFFORT_NAME_SUFFIX_RE, '').trim()
      : rawName;

  const familyLabel = strippedName || humanizeFamilyId(familyId);
  return { familyId, familyLabel, effort };
}

export function groupModelFamilies(models: AgyModelOption[]): ModelFamily[] {
  const map = new Map<string, ModelFamily>();

  for (const option of models) {
    if (!option?.modelId) continue;
    const { familyId, familyLabel, effort } = parseModelOption(option);
    let family = map.get(familyId);
    if (!family) {
      family = {
        id: familyId,
        label: familyLabel,
        efforts: [],
        variants: {},
      };
      map.set(familyId, family);
    } else if (familyLabel && familyLabel.length < family.label.length) {
      family.label = familyLabel;
    }

    if (!family.variants[effort]) {
      family.variants[effort] = option.modelId;
      family.efforts.push(effort);
    }
  }

  for (const family of map.values()) {
    family.efforts.sort(
      (a, b) => EFFORT_ORDER.indexOf(a) - EFFORT_ORDER.indexOf(b),
    );
  }

  return Array.from(map.values());
}

export function resolveSelection(
  families: ModelFamily[],
  selectedModelId?: string,
): {
  family: ModelFamily | null;
  effort: EffortLevel;
  modelId: string;
} {
  if (families.length === 0) {
    if (!selectedModelId) {
      return { family: null, effort: 'default', modelId: '' };
    }
    const parsed = parseModelOption({
      modelId: selectedModelId,
      name: '',
    });
    return {
      family: {
        id: parsed.familyId,
        label: parsed.familyLabel,
        efforts: [parsed.effort],
        variants: { [parsed.effort]: selectedModelId },
      },
      effort: parsed.effort,
      modelId: selectedModelId,
    };
  }

  if (selectedModelId) {
    for (const family of families) {
      for (const effort of family.efforts) {
        if (family.variants[effort] === selectedModelId) {
          return { family, effort, modelId: selectedModelId };
        }
      }
    }

    const parsed = parseModelOption({ modelId: selectedModelId, name: '' });
    const familyByPrefix = families.find(f => f.id === parsed.familyId);
    if (familyByPrefix) {
      const picked = pickModelIdForFamily(familyByPrefix, parsed.effort);
      const pickedEffort =
        familyByPrefix.efforts.find(e => familyByPrefix.variants[e] === picked) ??
        familyByPrefix.efforts[0] ??
        'default';
      return { family: familyByPrefix, effort: pickedEffort, modelId: picked };
    }
  }

  const fallbackFamily = families[0];
  const fallbackEffort =
    fallbackFamily.efforts.includes('high')
      ? 'high'
      : fallbackFamily.efforts[0] ?? 'default';
  const fallbackModelId =
    fallbackFamily.variants[fallbackEffort] ??
    Object.values(fallbackFamily.variants)[0] ??
    selectedModelId ??
    '';

  return {
    family: fallbackFamily,
    effort: fallbackEffort,
    modelId: fallbackModelId,
  };
}

const EFFORT_FALLBACK_ORDER: Record<EffortLevel, EffortLevel[]> = {
  xhigh: ['xhigh', 'high', 'medium', 'low', 'default'],
  high: ['high', 'medium', 'xhigh', 'low', 'default'],
  medium: ['medium', 'high', 'low', 'xhigh', 'default'],
  low: ['low', 'medium', 'high', 'xhigh', 'default'],
  default: ['default', 'high', 'medium', 'low', 'xhigh'],
};

export function pickModelIdForFamily(
  family: ModelFamily,
  desiredEffort: EffortLevel,
): string {
  const candidates = EFFORT_FALLBACK_ORDER[desiredEffort] ?? EFFORT_ORDER;
  for (const effort of candidates) {
    const candidateId = family.variants[effort];
    if (candidateId) return candidateId;
  }
  return Object.values(family.variants)[0] ?? '';
}

export function formatModelLabel(
  models: AgyModelOption[],
  modelId?: string,
): string {
  if (!modelId) return 'Mặc định (agy)';

  const option = models.find(m => m.modelId === modelId);
  const parsed = parseModelOption(
    option ?? { modelId, name: '' },
  );

  if (parsed.effort === 'default') {
    return parsed.familyLabel;
  }
  return `${parsed.familyLabel} · ${EFFORT_LABELS_VI[parsed.effort]}`;
}
