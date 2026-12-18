/**
 * Cô lập tiến trình, hồ sơ `--gemini-dir` và kiểm tra thư mục phiên ngoài `%TEMP%`
 * cho `agy` ACP v1 (port mẫu an toàn từ `alo247-core/src/agent/isolation.rs`).
 */
import { existsSync, mkdirSync, realpathSync, renameSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export interface AgyCommandSpec {
  program: string;
  args: string[];
  viaCmd: boolean;
}

function stripVerbatimPrefix(p: string): string {
  return p.startsWith('\\\\?\\') ? p.slice(4) : p;
}

export function canonicalizeBestEffort(targetPath: string): string {
  try {
    return stripVerbatimPrefix(realpathSync(/*turbopackIgnore: true*/ targetPath));
  } catch {
    let cur = path.resolve(targetPath);
    const suffix: string[] = [];
    while (true) {
      const parent = path.dirname(cur);
      const base = path.basename(cur);
      if (!base || parent === cur) break;
      suffix.push(base);
      cur = parent;
      try {
        let resolved = stripVerbatimPrefix(realpathSync(/*turbopackIgnore: true*/ cur));
        for (let i = suffix.length - 1; i >= 0; i -= 1) {
          resolved = path.join(resolved, suffix[i]);
        }
        return resolved;
      } catch {
        // Keep walking up
      }
    }
    return stripVerbatimPrefix(path.resolve(targetPath));
  }
}

export function normalizeForPrefixCompare(p: string): string {
  const norm = canonicalizeBestEffort(p).replace(/\//g, '\\').replace(/\\+$/, '');
  return process.platform === 'win32' ? norm.toLowerCase() : norm;
}

export function isPathInsideRoot(candidate: string, root: string): boolean {
  const candNorm = normalizeForPrefixCompare(candidate);
  const rootNorm = normalizeForPrefixCompare(root);
  if (!rootNorm) return false;
  if (candNorm === rootNorm) return true;
  return candNorm.startsWith(`${rootNorm}\\`);
}

export function isPathInsideTempDir(cwd: string): boolean {
  const roots = [os.tmpdir()];
  for (const key of ['TEMP', 'TMP', 'TMPDIR']) {
    const val = process.env[key]?.trim();
    if (val) roots.push(val);
  }
  return roots.some(root => isPathInsideRoot(cwd, root));
}

export function validateSessionCwd(cwd: string): void {
  if (isPathInsideTempDir(cwd)) {
    throw new Error(
      `Từ chối mở phiên agy trong thư mục tạm %TEMP% (${cwd}) để bảo đảm cô lập ghi tệp.`,
    );
  }
}

export function getLocalDataRoot(repoRoot = process.cwd()): string {
  return path.join(/*turbopackIgnore: true*/ repoRoot, 'local-data');
}

export function getAgyProfileDir(repoRoot = process.cwd()): string {
  return path.join(/*turbopackIgnore: true*/ getLocalDataRoot(repoRoot), 'agy-profile');
}

export function getAgentSessionsDir(repoRoot = process.cwd()): string {
  return path.join(/*turbopackIgnore: true*/ getLocalDataRoot(repoRoot), 'agent-sessions');
}

export function getViCacheDir(repoRoot = process.cwd()): string {
  return path.join(/*turbopackIgnore: true*/ getLocalDataRoot(repoRoot), 'vi-cache');
}

/**
 * Tạo `<repo>/local-data/agy-profile/antigravity-cli/settings.json` với danh sách
 * deny cứng cho công cụ ghi/lệnh/mạng, hoàn toàn không chạm `~/.gemini`.
 */
export function ensureIsolatedAgyProfile(repoRoot = process.cwd()): string {
  const profileDir = getAgyProfileDir(repoRoot);
  const settingsPath = path.join(/*turbopackIgnore: true*/ profileDir, 'antigravity-cli', 'settings.json');
  mkdirSync(/*turbopackIgnore: true*/ path.dirname(settingsPath), { recursive: true });
  const payload = JSON.stringify(
    {
      permissions: {
        deny: [
          'write_file(*)',
          'command(*)',
          'read_url(*)',
          'execute_url(*)',
        ],
      },
    },
    null,
    2,
  );
  const tmpPath = `${settingsPath}.tmp.${process.pid}.${Date.now()}`;
  writeFileSync(/*turbopackIgnore: true*/ tmpPath, `${payload}\n`, 'utf8');
  renameSync(/*turbopackIgnore: true*/ tmpPath, /*turbopackIgnore: true*/ settingsPath);
  return profileDir;
}

export function findAgyExecutable(): string | null {
  const envOverride = process.env.TUVI_AGY_PATH?.trim();
  if (envOverride && existsSync(/*turbopackIgnore: true*/ envOverride)) {
    return envOverride;
  }

  const dirs: string[] = [];
  if (process.env.PATH) {
    dirs.push(...process.env.PATH.split(path.delimiter).filter(Boolean));
  }
  if (process.env.LOCALAPPDATA) {
    dirs.push(path.join(/*turbopackIgnore: true*/ process.env.LOCALAPPDATA, 'agy', 'bin'));
  }

  const candidates =
    process.platform === 'win32'
      ? ['agy.exe', 'agy.cmd', 'agy']
      : ['agy'];

  for (const dir of dirs) {
    for (const name of candidates) {
      const full = path.join(/*turbopackIgnore: true*/ dir, name);
      if (existsSync(/*turbopackIgnore: true*/ full)) return full;
    }
  }
  return null;
}

export function buildAgyCommandSpec(
  program: string,
  profileDir: string,
): AgyCommandSpec {
  const isBatch =
    process.platform === 'win32' && /\.(cmd|bat)$/i.test(program);
  const acpArgs = [
    'acp',
    '--gemini-dir',
    profileDir,
    '--disable-telemetry',
  ];
  if (isBatch) {
    return {
      program: 'cmd.exe',
      args: ['/C', program, ...acpArgs],
      viaCmd: true,
    };
  }
  return {
    program,
    args: acpArgs,
    viaCmd: false,
  };
}

export function buildSanitizedEnv(extra?: Record<string, string>): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...process.env };
  for (const staleKey of [
    'CLAUDECODE',
    'CLAUDE_CODE_SESSION_ID',
    'CLAUDE_PID',
    'CLAUDE_EFFORT',
    'ELECTRON_RUN_AS_NODE',
    'CHROME_CRASHPAD_PIPE_NAME',
    'FORCE_CODE_TERMINAL',
  ]) {
    delete env[staleKey];
  }
  env.AGY_CLI_DISABLE_AUTO_UPDATE = 'true';
  if (extra) {
    for (const [k, v] of Object.entries(extra)) {
      env[k] = v;
    }
  }
  return env;
}
