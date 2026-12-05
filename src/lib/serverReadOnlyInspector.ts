/**
 * Server-Side Strictly Read-Only Codebase Inspector (Node.js)
 *
 * SECURITY BOUNDARY (NON-NEGOTIABLE):
 * - Strictly READ-ONLY: zero file write, append, patch, rename, delete, or execution.
 * - Strict path-traversal & symlink confinement via realpath + trailing path.sep boundary check.
 * - Hard denylist for secrets (.env, .env.*, keys, tokens, credentials, keystores),
 *   dependencies/VCS (node_modules, .git), build outputs (dist, build, android/app/build),
 *   and binary files.
 * - Bounded outputs: search <= 25 matches, code slice <= 150 lines, file size <= 512 KB.
 */

import fs from 'fs';
import path from 'path';

const MAX_SEARCH_RESULTS_HARD_CAP = 25;
const MAX_SLICE_LINES_HARD_CAP = 150;
const MAX_TREE_ENTRIES = 200;
const MAX_INSPECTABLE_FILE_BYTES = 512 * 1024;
const MAX_SEARCH_FILES_SCANNED = 800;

const BLOCKED_DIR_NAMES = new Set([
  'node_modules',
  '.git',
  'dist',
  'build',
  '.next',
  '.vercel',
  '.aistudio',
  '.gradle',
  '.idea',
  '.vscode',
  '__pycache__',
  '.venv',
  'venv',
  'coverage',
  'captures',
  'intermediates',
  'outputs',
  'generated',
]);

const BLOCKED_EXACT_FILENAMES = new Set([
  '.env',
  '.envrc',
  'google-services.json',
  'local.properties',
  'debug.keystore',
  'release.keystore',
  'package-lock.json',
  'bun.lock',
  'bun.lockb',
  'yarn.lock',
  'pnpm-lock.yaml',
  'config.json',
  'bridge.log',
  'bridge.pid',
]);

const BLOCKED_EXTENSIONS = new Set([
  '.env',
  '.pem',
  '.key',
  '.p12',
  '.pfx',
  '.jks',
  '.keystore',
  '.crt',
  '.cer',
  '.der',
  '.sqlite',
  '.sqlite3',
  '.db',
  '.wasm',
  '.onnx',
  '.data',
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.webp',
  '.ico',
  '.bmp',
  '.svgz',
  '.mp3',
  '.mp4',
  '.wav',
  '.ogg',
  '.m4a',
  '.webm',
  '.zip',
  '.tar',
  '.gz',
  '.7z',
  '.rar',
  '.apk',
  '.aab',
  '.jar',
  '.dex',
  '.so',
  '.dll',
  '.exe',
  '.bin',
  '.pdf',
  '.ttf',
  '.otf',
  '.woff',
  '.woff2',
  '.lock',
]);

const BLOCKED_NAME_SUBSTRINGS = [
  'secret',
  'credential',
  'keystore',
  'id_rsa',
  'id_ed25519',
  'service-account',
  'firebase-adminsdk',
];

function redactSecrets(text: string): string {
  return text
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, '[REDACTED_GOOGLE_KEY]')
    .replace(/\bsk-[A-Za-z0-9_-]{16,}/g, '[REDACTED_SECRET_KEY]')
    .replace(/\bgh[pousr]_[A-Za-z0-9]{20,}/g, '[REDACTED_GH_TOKEN]')
    .replace(/\bya29\.[A-Za-z0-9._-]{16,}/g, '[REDACTED_OAUTH_TOKEN]')
    .replace(/\bBearer\s+[A-Za-z0-9._~+/=-]{16,}/gi, 'Bearer [REDACTED_TOKEN]')
    .replace(
      /-----BEGIN [A-Z ]+PRIVATE KEY-----[\s\S]*?-----END [A-Z ]+PRIVATE KEY-----/g,
      '[REDACTED_PRIVATE_KEY]'
    );
}

export function isBlockedRelativePath(relPath: string): { blocked: boolean; reason?: string } {
  const normalized = relPath.replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
  if (!normalized || normalized === '.') return { blocked: false };

  const segments = normalized.split('/').filter(Boolean);
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    const lower = seg.toLowerCase();

    if (seg === '..' || seg === '.') {
      return { blocked: true, reason: 'Path traversal segment is not permitted.' };
    }
    if (BLOCKED_DIR_NAMES.has(lower)) {
      return { blocked: true, reason: `Access to restricted directory "${seg}" is blocked.` };
    }
    if (lower === '.env' || lower.startsWith('.env.') || lower.endsWith('.env')) {
      return { blocked: true, reason: 'Access to .env secret files is strictly blocked.' };
    }
    if (BLOCKED_EXACT_FILENAMES.has(lower)) {
      return { blocked: true, reason: `Access to restricted file "${seg}" is blocked.` };
    }
    for (const bad of BLOCKED_NAME_SUBSTRINGS) {
      if (lower.includes(bad)) {
        return { blocked: true, reason: `Access to sensitive credential file "${seg}" is blocked.` };
      }
    }
    if (i === segments.length - 1) {
      const ext = path.extname(lower);
      if (ext && BLOCKED_EXTENSIONS.has(ext)) {
        return { blocked: true, reason: `Binary or sensitive extension "${ext}" is blocked.` };
      }
    }
  }

  return { blocked: false };
}

function resolveSandboxedPath(
  projectRoot: string,
  rawSubpath?: string
): { ok: true; absPath: string; relPath: string; canonicalRoot: string } | { ok: false; error: string } {
  let canonicalRoot: string;
  try {
    canonicalRoot = fs.realpathSync(projectRoot);
  } catch {
    return { ok: false, error: 'Project root directory is unavailable.' };
  }

  const input = (rawSubpath ?? '').trim();
  if (input.includes('\0')) {
    return { ok: false, error: 'Null byte in path is not permitted.' };
  }
  if (
    path.isAbsolute(input) ||
    input.startsWith('/') ||
    input.startsWith('\\') ||
    /^[a-zA-Z]:[\\/]/.test(input)
  ) {
    return { ok: false, error: 'Absolute paths are not permitted; use a relative project path.' };
  }

  const normalizedInput = input.replace(/\\/g, '/').replace(/^\/+/, '');
  const preCheck = isBlockedRelativePath(normalizedInput);
  if (preCheck.blocked) {
    return { ok: false, error: preCheck.reason || 'Requested path is blocked by security policy.' };
  }

  const candidate = path.resolve(canonicalRoot, normalizedInput || '.');
  const rootWithSep = canonicalRoot.endsWith(path.sep) ? canonicalRoot : `${canonicalRoot}${path.sep}`;
  if (candidate !== canonicalRoot && !candidate.startsWith(rootWithSep)) {
    return { ok: false, error: 'Path traversal outside JARVIS project root is blocked.' };
  }

  if (!fs.existsSync(candidate)) {
    return { ok: false, error: `Path does not exist: ${normalizedInput || '.'}` };
  }

  let realTarget: string;
  try {
    realTarget = fs.realpathSync(candidate);
  } catch {
    return { ok: false, error: 'Unable to resolve target path.' };
  }

  if (realTarget !== canonicalRoot && !realTarget.startsWith(rootWithSep)) {
    return { ok: false, error: 'Symlink escape outside JARVIS project root is blocked.' };
  }

  const relPath = path.relative(canonicalRoot, realTarget).replace(/\\/g, '/');
  const postCheck = isBlockedRelativePath(relPath);
  if (postCheck.blocked) {
    return { ok: false, error: postCheck.reason || 'Resolved path is blocked by security policy.' };
  }

  return { ok: true, absPath: realTarget, relPath: relPath || '.', canonicalRoot };
}

function isBinaryBuffer(buf: Buffer): boolean {
  const sampleLen = Math.min(buf.length, 4096);
  for (let i = 0; i < sampleLen; i++) {
    if (buf[i] === 0) return true;
  }
  return false;
}

export function inspectProjectTree(projectRoot: string, subpath?: string) {
  const resolved = resolveSandboxedPath(projectRoot, subpath);
  if ('error' in resolved) {
    return { ok: false as const, error: resolved.error };
  }

  const stat = fs.statSync(resolved.absPath);
  if (!stat.isDirectory()) {
    return {
      ok: true as const,
      subpath: resolved.relPath,
      entries: [{ path: resolved.relPath, type: 'file' as const, sizeBytes: stat.size }],
      truncated: false,
    };
  }

  const entries: Array<{ path: string; type: 'dir' | 'file'; sizeBytes?: number }> = [];
  let truncated = false;

  const walk = (dirPath: string, depth: number) => {
    if (depth > 2 || entries.length >= MAX_TREE_ENTRIES) {
      if (entries.length >= MAX_TREE_ENTRIES) truncated = true;
      return;
    }

    let dirItems: fs.Dirent[];
    try {
      dirItems = fs.readdirSync(dirPath, { withFileTypes: true });
    } catch {
      return;
    }

    dirItems.sort((a, b) => {
      if (a.isDirectory() !== b.isDirectory()) return a.isDirectory() ? -1 : 1;
      return a.name.localeCompare(b.name);
    });

    for (const item of dirItems) {
      if (entries.length >= MAX_TREE_ENTRIES) {
        truncated = true;
        break;
      }
      if (item.isSymbolicLink()) continue;

      const childAbs = path.join(dirPath, item.name);
      const childRel = path.relative(resolved.canonicalRoot, childAbs).replace(/\\/g, '/');
      if (isBlockedRelativePath(childRel).blocked) continue;

      if (item.isDirectory()) {
        entries.push({ path: childRel, type: 'dir' });
        if (depth < 2) {
          walk(childAbs, depth + 1);
        }
      } else if (item.isFile()) {
        let sizeBytes = 0;
        try {
          sizeBytes = fs.statSync(childAbs).size;
        } catch {
          // ignore
        }
        entries.push({ path: childRel, type: 'file', sizeBytes });
      }
    }
  };

  walk(resolved.absPath, 0);

  return {
    ok: true as const,
    subpath: resolved.relPath,
    entries,
    count: entries.length,
    truncated,
  };
}

export function searchProjectCode(
  projectRoot: string,
  rawQuery: string,
  requestedMaxResults = MAX_SEARCH_RESULTS_HARD_CAP
) {
  const query = (rawQuery ?? '').trim();
  if (!query) {
    return { ok: false as const, error: 'Search query cannot be empty.' };
  }
  if (query.length > 120) {
    return { ok: false as const, error: 'Search query exceeds maximum length of 120 characters.' };
  }

  const maxResults = Math.max(
    1,
    Math.min(MAX_SEARCH_RESULTS_HARD_CAP, Math.floor(Number(requestedMaxResults) || MAX_SEARCH_RESULTS_HARD_CAP))
  );

  const rootCheck = resolveSandboxedPath(projectRoot, '');
  if ('error' in rootCheck) {
    return { ok: false as const, error: rootCheck.error };
  }

  // Safely compile regex only if simple (prevent ReDoS nested quantifiers); otherwise literal match
  let regex: RegExp | null = null;
  const hasUnsafeQuantifier = /(\([^)]*[+*][^)]*\)[+*])|(\{[^}]*\}[+*])/.test(query);
  if (!hasUnsafeQuantifier) {
    try {
      regex = new RegExp(query, 'i');
    } catch {
      regex = null;
    }
  }
  const lowerQuery = query.toLowerCase();

  const matches: Array<{ file: string; line: number; preview: string }> = [];
  let scannedFiles = 0;
  let truncated = false;

  const walkSearch = (dirPath: string) => {
    if (matches.length >= maxResults || scannedFiles >= MAX_SEARCH_FILES_SCANNED) {
      truncated = true;
      return;
    }

    let items: fs.Dirent[];
    try {
      items = fs.readdirSync(dirPath, { withFileTypes: true });
    } catch {
      return;
    }

    items.sort((a, b) => a.name.localeCompare(b.name));

    for (const item of items) {
      if (matches.length >= maxResults || scannedFiles >= MAX_SEARCH_FILES_SCANNED) {
        truncated = true;
        break;
      }
      if (item.isSymbolicLink()) continue;

      const childAbs = path.join(dirPath, item.name);
      const childRel = path.relative(rootCheck.canonicalRoot, childAbs).replace(/\\/g, '/');
      if (isBlockedRelativePath(childRel).blocked) continue;

      if (item.isDirectory()) {
        walkSearch(childAbs);
      } else if (item.isFile()) {
        let stat: fs.Stats;
        try {
          stat = fs.statSync(childAbs);
        } catch {
          continue;
        }
        if (stat.size === 0 || stat.size > MAX_INSPECTABLE_FILE_BYTES) continue;

        let buf: Buffer;
        try {
          buf = fs.readFileSync(childAbs);
        } catch {
          continue;
        }
        if (isBinaryBuffer(buf)) continue;

        scannedFiles++;
        const lines = buf.toString('utf8').split(/\r?\n/);
        for (let i = 0; i < lines.length; i++) {
          const lineText = lines[i];
          const hit = regex ? regex.test(lineText) : lineText.toLowerCase().includes(lowerQuery);
          if (hit) {
            matches.push({
              file: childRel,
              line: i + 1,
              preview: redactSecrets(lineText.trim()).slice(0, 220),
            });
            if (matches.length >= maxResults) {
              truncated = true;
              break;
            }
          }
        }
      }
    }
  };

  walkSearch(rootCheck.canonicalRoot);

  return {
    ok: true as const,
    query,
    matchMode: regex ? 'regex_insensitive' : 'literal_insensitive',
    matches,
    count: matches.length,
    scannedFiles,
    truncated,
  };
}

export function readCodeSlice(
  projectRoot: string,
  filePath: string,
  requestedStartLine = 1,
  requestedEndLine = 120
) {
  const cleanFile = (filePath ?? '').trim();
  if (!cleanFile) {
    return { ok: false as const, error: 'file_path is required.' };
  }

  const resolved = resolveSandboxedPath(projectRoot, cleanFile);
  if ('error' in resolved) {
    return { ok: false as const, error: resolved.error };
  }

  const stat = fs.statSync(resolved.absPath);
  if (!stat.isFile()) {
    return { ok: false as const, error: `Target is not a regular file: ${resolved.relPath}` };
  }
  if (stat.size > MAX_INSPECTABLE_FILE_BYTES) {
    return {
      ok: false as const,
      error: `File exceeds ${MAX_INSPECTABLE_FILE_BYTES} byte inspection cap (${stat.size} bytes).`,
    };
  }

  const buf = fs.readFileSync(resolved.absPath);
  if (isBinaryBuffer(buf)) {
    return { ok: false as const, error: 'Binary file inspection is blocked.' };
  }

  const allLines = buf.toString('utf8').split(/\r?\n/);
  const totalLines = allLines.length;
  const startLine = Math.max(1, Math.min(totalLines, Math.floor(Number(requestedStartLine) || 1)));
  const rawEnd = Math.floor(Number(requestedEndLine) || startLine + MAX_SLICE_LINES_HARD_CAP - 1);
  const clampedEnd = Math.max(
    startLine,
    Math.min(totalLines, Math.min(rawEnd, startLine + MAX_SLICE_LINES_HARD_CAP - 1))
  );

  const numberedLines: string[] = [];
  for (let lineNo = startLine; lineNo <= clampedEnd; lineNo++) {
    numberedLines.push(`${lineNo}: ${redactSecrets(allLines[lineNo - 1] ?? '')}`);
  }

  return {
    ok: true as const,
    filePath: resolved.relPath,
    startLine,
    endLine: clampedEnd,
    totalLines,
    lineCapEnforced: MAX_SLICE_LINES_HARD_CAP,
    truncated: clampedEnd < totalLines,
    content: numberedLines.join('\n'),
  };
}
