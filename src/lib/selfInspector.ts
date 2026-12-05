/**
 * Strictly Read-Only Self-Inspector Client & Diagnostic Advisor Orchestrator
 *
 * SECURITY BOUNDARY:
 * - Strictly READ-ONLY: only supports tree, search (<=25), and bounded slice (<=150 lines).
 * - Zero file write, patch, delete, rename, or execution capability.
 * - Transport order:
 *     1. Local PC Bridge (companion/jarvis_os_bridge.py v4.3+) when online
 *     2. Local Dev Server strictly read-only fallback (/api/self-inspect/*) when running locally
 *     3. Graceful Offline / Mobile APK fallback -> embedded jarvisBlueprint + live diagnosticCollector
 *        (explicitly notifies the AI that live source reading is offline so it never fabricates lines)
 */

import { getApiRequestHeaders, isNativeApp, resolveApiUrl } from './apiConfig';
import {
  getCompactBlueprintSummary,
  JARVIS_ARCHITECTURE_MODULES,
  JARVIS_TOOL_REGISTRY,
} from '../data/jarvisBlueprint';
import {
  collectLiveCapabilitySnapshot,
  getDiagnosticEventCount,
  getDiagnosticEvents,
  recordDiagnosticEvent,
} from './diagnosticCollector';

export type SelfInspectOperation = 'tree' | 'search' | 'read_slice';

export interface BridgeInspectTransport {
  isBridgeInspectAvailable: () => Promise<boolean>;
  executeReadOnlyAction: (
    action: 'inspect_project_tree' | 'search_project_code' | 'read_code_slice',
    params: Record<string, unknown>
  ) => Promise<{ ok: boolean; data?: Record<string, unknown>; error?: string }>;
}

let bridgeTransport: BridgeInspectTransport | null = null;

export function registerSelfInspectorBridgeTransport(transport: BridgeInspectTransport): void {
  bridgeTransport = transport;
}

const CLIENT_BLOCKED_SEGMENTS = new Set([
  '..',
  'node_modules',
  '.git',
  'dist',
  'build',
  '.aistudio',
  '.gradle',
  '__pycache__',
]);

const CLIENT_BLOCKED_FILES = new Set([
  '.env',
  '.envrc',
  'google-services.json',
  'local.properties',
  'debug.keystore',
  'release.keystore',
  'config.json',
]);

function validateRelativeClientPath(rawPath: string): { ok: true; value: string } | { ok: false; error: string } {
  const clean = (rawPath || '').trim().replace(/\\/g, '/');
  if (!clean) return { ok: true, value: '' };
  if (clean.includes('\0')) {
    return { ok: false, error: 'Invalid path.' };
  }
  if (clean.startsWith('/') || /^[a-zA-Z]:/.test(clean)) {
    return { ok: false, error: 'Absolute paths are blocked. Use a relative project path such as "src/App.tsx".' };
  }
  const segments = clean.split('/').filter(Boolean);
  for (const seg of segments) {
    const lower = seg.toLowerCase();
    if (CLIENT_BLOCKED_SEGMENTS.has(lower)) {
      return { ok: false, error: `Access to "${seg}" is strictly blocked by security policy.` };
    }
    if (
      lower === '.env' ||
      lower.startsWith('.env.') ||
      lower.endsWith('.env') ||
      CLIENT_BLOCKED_FILES.has(lower) ||
      /secret|credential|keystore|id_rsa|id_ed25519|service-account|firebase-adminsdk/i.test(lower)
    ) {
      return { ok: false, error: `Access to sensitive file "${seg}" is strictly blocked.` };
    }
  }
  return { ok: true, value: clean };
}

async function tryLocalDevServerInspect(
  endpoint: '/api/self-inspect/tree' | '/api/self-inspect/search' | '/api/self-inspect/slice',
  payload: Record<string, unknown>
): Promise<{ reachable: boolean; ok: boolean; data?: Record<string, unknown>; error?: string }> {
  // Standalone native APK does not host local dev source files on localhost
  if (isNativeApp()) {
    return { reachable: false, ok: false };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);
  try {
    const res = await fetch(resolveApiUrl(endpoint), {
      method: 'POST',
      headers: getApiRequestHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    if (!contentType.includes('application/json')) {
      return { reachable: false, ok: false };
    }

    const json = (await res.json()) as Record<string, unknown>;

    // 403 disabled-in-production or 404 route-not-found means live local dev server is unavailable
    if (res.status === 403 || res.status === 404) {
      return {
        reachable: false,
        ok: false,
        error: typeof json.error === 'string' ? json.error : undefined,
      };
    }

    if (!res.ok || json.ok === false) {
      return {
        reachable: true,
        ok: false,
        error: typeof json.error === 'string' ? json.error : `Inspection rejected (${res.status}).`,
      };
    }

    return { reachable: true, ok: true, data: json };
  } catch {
    return { reachable: false, ok: false };
  } finally {
    clearTimeout(timer);
  }
}

async function buildOfflineFallbackResponse(
  operation: SelfInspectOperation,
  requestedTarget: string,
  reason: string
): Promise<Record<string, unknown>> {
  const [capabilities] = await Promise.all([collectLiveCapabilitySnapshot()]);
  const recentErrors = getDiagnosticEvents(20);
  const counts = getDiagnosticEventCount();

  // Provide helpful blueprint matches if the user searched or asked about a specific module
  const queryLower = requestedTarget.trim().toLowerCase();
  const matchingModules = queryLower
    ? JARVIS_ARCHITECTURE_MODULES.filter(
        (m) =>
          m.name.toLowerCase().includes(queryLower) ||
          m.responsibility.toLowerCase().includes(queryLower) ||
          m.paths.some((p) => p.toLowerCase().includes(queryLower))
      )
    : JARVIS_ARCHITECTURE_MODULES;

  const matchingTools = queryLower
    ? JARVIS_TOOL_REGISTRY.filter(
        (t) =>
          t.name.toLowerCase().includes(queryLower) ||
          t.purpose.toLowerCase().includes(queryLower)
      )
    : [];

  return {
    status: 'offline_fallback',
    readOnly: true,
    liveSourceReadingAvailable: false,
    requestedOperation: operation,
    requestedTarget: requestedTarget || '.',
    sourceTransport: 'embedded_blueprint_and_runtime_logs',
    offlineReason: reason,
    honestyDirective:
      'IMPORTANT: Live source-file reading is currently OFFLINE (PC Bridge is unreachable and local dev server source access is unavailable). Explicitly tell the user that live source reading is offline, and base your 4-part diagnostic answer strictly on the embedded architecture blueprint, verified module paths, live runtime error logs, and active capability blockers returned here — NEVER invent line numbers or pretend you read live code.',
    blueprint: getCompactBlueprintSummary(),
    matchingModules: matchingModules.slice(0, 8),
    matchingTools: matchingTools.slice(0, 12),
    diagnosticSummary: {
      uniqueErrorsCaptured: counts.uniqueEvents,
      totalErrorOccurrences: counts.totalOccurrences,
      recentErrors,
    },
    liveCapabilities: capabilities,
  };
}

export async function inspectOwnProjectTree(subpath = ''): Promise<Record<string, unknown>> {
  const pathCheck = validateRelativeClientPath(subpath);
  if ('error' in pathCheck) {
    return { status: 'blocked', ok: false, readOnly: true, error: pathCheck.error };
  }

  // 1. Try PC Bridge first
  if (bridgeTransport && (await bridgeTransport.isBridgeInspectAvailable())) {
    const res = await bridgeTransport.executeReadOnlyAction('inspect_project_tree', {
      subpath: pathCheck.value,
    });
    if (res.ok && res.data) {
      return {
        status: 'ok',
        readOnly: true,
        liveSourceReadingAvailable: true,
        sourceTransport: 'pc_bridge',
        ...res.data,
      };
    }
    if (res.error && /blocked|permission|traversal|secret|restricted/i.test(res.error)) {
      return { status: 'blocked', ok: false, readOnly: true, error: res.error };
    }
  }

  // 2. Fallback to Local Dev Server strictly read-only route
  const devRes = await tryLocalDevServerInspect('/api/self-inspect/tree', {
    subpath: pathCheck.value,
  });
  if (devRes.reachable) {
    if (devRes.ok && devRes.data) {
      return {
        status: 'ok',
        readOnly: true,
        liveSourceReadingAvailable: true,
        sourceTransport: 'local_dev_server',
        ...devRes.data,
      };
    }
    return {
      status: 'blocked',
      ok: false,
      readOnly: true,
      sourceTransport: 'local_dev_server',
      error: devRes.error || 'Unable to list requested path.',
    };
  }

  // 3. Graceful Offline / Mobile fallback
  return buildOfflineFallbackResponse(
    'tree',
    pathCheck.value,
    isNativeApp()
      ? 'Running on Mobile APK with Local PC Bridge offline (APK bundles compiled assets only).'
      : 'Local PC Bridge is offline and local dev server inspection is unavailable.'
  );
}

export async function searchOwnProjectCode(
  query: string,
  maxResults = 25
): Promise<Record<string, unknown>> {
  const cleanQuery = (query || '').trim();
  if (!cleanQuery) {
    return { status: 'error', ok: false, readOnly: true, error: 'Search query is required.' };
  }
  const safeMax = Math.max(1, Math.min(25, Math.floor(Number(maxResults) || 25)));

  // 1. Try PC Bridge first
  if (bridgeTransport && (await bridgeTransport.isBridgeInspectAvailable())) {
    const res = await bridgeTransport.executeReadOnlyAction('search_project_code', {
      query: cleanQuery,
      max_results: safeMax,
    });
    if (res.ok && res.data) {
      return {
        status: 'ok',
        readOnly: true,
        liveSourceReadingAvailable: true,
        sourceTransport: 'pc_bridge',
        ...res.data,
      };
    }
    if (res.error && /blocked|permission|traversal|secret|restricted/i.test(res.error)) {
      return { status: 'blocked', ok: false, readOnly: true, error: res.error };
    }
  }

  // 2. Fallback to Local Dev Server
  const devRes = await tryLocalDevServerInspect('/api/self-inspect/search', {
    query: cleanQuery,
    max_results: safeMax,
  });
  if (devRes.reachable) {
    if (devRes.ok && devRes.data) {
      return {
        status: 'ok',
        readOnly: true,
        liveSourceReadingAvailable: true,
        sourceTransport: 'local_dev_server',
        ...devRes.data,
      };
    }
    return {
      status: 'error',
      ok: false,
      readOnly: true,
      sourceTransport: 'local_dev_server',
      error: devRes.error || 'Code search failed.',
    };
  }

  // 3. Graceful Offline / Mobile fallback
  return buildOfflineFallbackResponse(
    'search',
    cleanQuery,
    isNativeApp()
      ? 'Running on Mobile APK with Local PC Bridge offline.'
      : 'Local PC Bridge is offline and local dev server inspection is unavailable.'
  );
}

export async function readOwnCodeSlice(
  filePath: string,
  startLine = 1,
  endLine = 120
): Promise<Record<string, unknown>> {
  const pathCheck = validateRelativeClientPath(filePath);
  if ('error' in pathCheck) {
    return { status: 'blocked', ok: false, readOnly: true, error: pathCheck.error };
  }
  if (!pathCheck.value) {
    return { status: 'error', ok: false, readOnly: true, error: 'file_path is required for read_slice.' };
  }

  const safeStart = Math.max(1, Math.floor(Number(startLine) || 1));
  const rawEnd = Math.floor(Number(endLine) || safeStart + 119);
  const safeEnd = Math.max(safeStart, Math.min(rawEnd, safeStart + 149));

  // 1. Try PC Bridge first
  if (bridgeTransport && (await bridgeTransport.isBridgeInspectAvailable())) {
    const res = await bridgeTransport.executeReadOnlyAction('read_code_slice', {
      file_path: pathCheck.value,
      start_line: safeStart,
      end_line: safeEnd,
    });
    if (res.ok && res.data) {
      return {
        status: 'ok',
        readOnly: true,
        liveSourceReadingAvailable: true,
        sourceTransport: 'pc_bridge',
        ...res.data,
      };
    }
    if (res.error && /blocked|permission|traversal|secret|restricted|binary|does not exist/i.test(res.error)) {
      return { status: 'blocked', ok: false, readOnly: true, error: res.error };
    }
  }

  // 2. Fallback to Local Dev Server
  const devRes = await tryLocalDevServerInspect('/api/self-inspect/slice', {
    file_path: pathCheck.value,
    start_line: safeStart,
    end_line: safeEnd,
  });
  if (devRes.reachable) {
    if (devRes.ok && devRes.data) {
      return {
        status: 'ok',
        readOnly: true,
        liveSourceReadingAvailable: true,
        sourceTransport: 'local_dev_server',
        ...devRes.data,
      };
    }
    return {
      status: 'blocked',
      ok: false,
      readOnly: true,
      sourceTransport: 'local_dev_server',
      error: devRes.error || 'Unable to read requested file slice.',
    };
  }

  // 3. Graceful Offline / Mobile fallback
  return buildOfflineFallbackResponse(
    'read_slice',
    pathCheck.value,
    isNativeApp()
      ? 'Running on Mobile APK with Local PC Bridge offline.'
      : 'Local PC Bridge is offline and local dev server inspection is unavailable.'
  );
}

export async function runSelfDiagnosticsTool(
  args: Record<string, unknown> = {}
): Promise<Record<string, unknown>> {
  try {
    const includeBlueprint = args.include_blueprint !== false && args.includeBlueprint !== false;
    const rawLimit = Number(args.event_limit ?? args.eventLimit ?? 30);
    const eventLimit = Math.max(1, Math.min(100, Number.isFinite(rawLimit) ? rawLimit : 30));

    const capabilities = await collectLiveCapabilitySnapshot();
    const recentErrors = getDiagnosticEvents(eventLimit);
    const counts = getDiagnosticEventCount();

    const liveCodeInspectionAvailable =
      (bridgeTransport ? await bridgeTransport.isBridgeInspectAvailable() : false) ||
      (!isNativeApp() &&
        typeof window !== 'undefined' &&
        (window.location.hostname === 'localhost' ||
          window.location.hostname === '127.0.0.1' ||
          window.location.hostname.includes('ais-dev-')));

    return {
      status: 'ok',
      readOnly: true,
      securityBoundary: 'STRICTLY_READ_ONLY_ZERO_SELF_MODIFICATION',
      liveCodeInspectionLikelyAvailable: liveCodeInspectionAvailable,
      systemHealth: {
        clean: counts.uniqueEvents === 0,
        uniqueErrorsCaptured: counts.uniqueEvents,
        totalErrorOccurrences: counts.totalOccurrences,
        recentErrors,
      },
      liveCapabilities: capabilities,
      ...(includeBlueprint ? { blueprint: getCompactBlueprintSummary() } : {}),
    };
  } catch (err) {
    recordDiagnosticEvent({
      category: 'tool_error',
      source: 'get_self_diagnostics',
      message: err instanceof Error ? err.message : String(err),
      stack: err instanceof Error ? err.stack : undefined,
    });
    return {
      status: 'error',
      readOnly: true,
      error: err instanceof Error ? err.message : 'Failed to collect self-diagnostics.',
    };
  }
}

export async function runInspectOwnCodebaseTool(
  args: Record<string, unknown> = {}
): Promise<Record<string, unknown>> {
  const rawOp = String(args.operation || args.mode || '').trim().toLowerCase();
  const operation: SelfInspectOperation =
    rawOp === 'search' || rawOp === 'search_project_code'
      ? 'search'
      : rawOp === 'read_slice' || rawOp === 'slice' || rawOp === 'read_code_slice' || rawOp === 'read'
        ? 'read_slice'
        : 'tree';

  if (operation === 'tree') {
    const subpath = String(args.subpath || args.path || args.directory || '');
    return inspectOwnProjectTree(subpath);
  }
  if (operation === 'search') {
    const query = String(args.query || args.pattern || '');
    const maxResults = Number(args.max_results ?? args.maxResults ?? 25);
    return searchOwnProjectCode(query, maxResults);
  }
  const filePath = String(args.file_path || args.filePath || args.path || '');
  const startLine = Number(args.start_line ?? args.startLine ?? 1);
  const endLine = Number(args.end_line ?? args.endLine ?? 120);
  return readOwnCodeSlice(filePath, startLine, endLine);
}

export interface LiveDiagnosticToolArtifact {
  toolName: 'get_self_diagnostics' | 'inspect_own_codebase';
  args: Record<string, unknown>;
  response: Record<string, unknown>;
}

/**
 * Formats verified read-only tool outputs from a Live Voice turn into the full
 * 4-part engineering Markdown report for automatic Chat delivery while JARVIS
 * speaks only a concise executive summary aloud. Strictly cites verified logs,
 * capabilities, and code slices with zero fabricated line numbers or guesses.
 */
export function formatVerifiedDiagnosticReportMarkdown(
  artifacts: LiveDiagnosticToolArtifact[],
  userUtterance?: string
): string {
  const diagPayload = artifacts.find((a) => a.toolName === 'get_self_diagnostics')?.response;
  const codeArtifacts = artifacts.filter((a) => a.toolName === 'inspect_own_codebase');

  // Pull live local telemetry if only inspect_own_codebase ran
  const recentErrors: Array<Record<string, unknown>> =
    (diagPayload?.systemHealth as { recentErrors?: Array<Record<string, unknown>> } | undefined)
      ?.recentErrors ??
    (getDiagnosticEvents(15) as unknown as Array<Record<string, unknown>>);

  const uniqueErrors =
    (diagPayload?.systemHealth as { uniqueErrorsCaptured?: number } | undefined)
      ?.uniqueErrorsCaptured ?? getDiagnosticEventCount().uniqueEvents;

  const liveCaps =
    (diagPayload?.liveCapabilities as Record<string, unknown> | undefined) ??
    (codeArtifacts[0]?.response?.liveCapabilities as Record<string, unknown> | undefined);

  const activeBlockers: string[] = Array.isArray(liveCaps?.activeBlockers)
    ? (liveCaps.activeBlockers as unknown[]).map((b) => String(b)).filter(Boolean)
    : [];

  const offlineCodeFallback = codeArtifacts.find(
    (a) => a.response?.status === 'offline_fallback' || a.response?.liveSourceReadingAvailable === false
  );

  // Section 1: System Health & Detected Bugs
  const healthLines: string[] = [];
  if (uniqueErrors === 0 || recentErrors.length === 0) {
    healthLines.push('- Runtime error buffer is **clean** (0 captured runtime errors).');
  } else {
    healthLines.push(
      `- Captured **${uniqueErrors}** unique runtime ${uniqueErrors === 1 ? 'issue' : 'issues'} in the diagnostic ring buffer:`
    );
    for (const ev of recentErrors.slice(0, 6)) {
      const cat = String(ev.category || 'error');
      const src = String(ev.source || 'runtime');
      const msg = String(ev.message || 'Unknown error').slice(0, 180);
      const count = Number(ev.count ?? ev.occurrences ?? 1);
      const countTag = count > 1 ? ` (×${count})` : '';
      healthLines.push(`  - \`[${cat}]\` **${src}**${countTag}: ${msg}`);
    }
  }

  for (const art of codeArtifacts) {
    const res = art.response;
    if (res?.status === 'ok') {
      const transport = String(res.sourceTransport || 'read_only');
      if (typeof res.filePath === 'string' && typeof res.startLine === 'number') {
        healthLines.push(
          `- Inspected live code slice \`${res.filePath}:${res.startLine}-${res.endLine}\` (read-only via \`${transport}\`).`
        );
      } else if (Array.isArray(res.matches)) {
        const query = String(res.query || art.args.query || '');
        healthLines.push(
          `- Live code search for \`${query}\` returned **${res.matches.length}** verified match${res.matches.length === 1 ? '' : 'es'} (via \`${transport}\`):`
        );
        for (const m of (res.matches as Array<Record<string, unknown>>).slice(0, 5)) {
          healthLines.push(
            `  - \`${String(m.file)}:${String(m.line)}\` — \`${String(m.preview || '').slice(0, 110)}\``
          );
        }
      } else if (Array.isArray(res.entries)) {
        healthLines.push(
          `- Inspected project directory \`${String(res.subpath || '.')}\` (${res.entries.length} visible entries via \`${transport}\`).`
        );
      }
    } else if (res?.status === 'blocked') {
      healthLines.push(
        `- Security boundary blocked requested path: ${String(res.error || 'Restricted target')}.`
      );
    }
  }

  // Section 2: Active Blockers & Limitations
  const blockerLines: string[] = [];
  if (offlineCodeFallback) {
    blockerLines.push(
      `- **Live source-file reading is offline:** ${String(
        offlineCodeFallback.response?.offlineReason ||
          'PC Bridge is unreachable and local dev server inspection is unavailable.'
      )} Diagnosis is strictly grounded in the embedded architecture blueprint and live runtime telemetry.`
    );
  }
  for (const b of activeBlockers) {
    blockerLines.push(`- ${b}`);
  }
  if (blockerLines.length === 0) {
    const platformObj = liveCaps?.platform as { runtime?: string } | string | undefined;
    const platformLabel =
      typeof platformObj === 'string'
        ? platformObj
        : platformObj?.runtime || (isNativeApp() ? 'android_capacitor_apk' : 'web_browser');
    blockerLines.push(`- No active capability blockers detected on \`${platformLabel}\`.`);
  }

  // Section 3: Exact Fix Blueprint (Manual / AI-Studio Ready)
  const fixLines: string[] = [];
  if (recentErrors.length > 0) {
    const topCategories = new Set(recentErrors.map((e) => String(e.category || '')));
    if (topCategories.has('api_error') || topCategories.has('timeout_error')) {
      fixLines.push(
        '- **API / Stream Failures:** Inspect `src/services/jarvisApi.ts` (`streamChat` watchdog & status handling) and verify API key / backend `/api/chat` availability in Settings.'
      );
    }
    if (topCategories.has('speech_error') || topCategories.has('audio_mic_error')) {
      fixLines.push(
        '- **Voice / Mic Errors:** Verify microphone permissions in OS/browser settings, then inspect `src/hooks/useSpeechDictation.ts` and `src/components/LiveVoiceMode.tsx` for mic contention or WebView audio focus issues.'
      );
    }
    if (topCategories.has('tool_error')) {
      fixLines.push(
        '- **Tool Execution Failures:** Review the failing tool name in Section 1 and audit its handler in `src/lib/automationBridge.ts` (or `companion/jarvis_os_bridge.py` for PC Bridge actions).'
      );
    }
    if (topCategories.has('runtime_error') || topCategories.has('unhandled_rejection')) {
      fixLines.push(
        '- **Unhandled Runtime Exception:** Reproduce the active view/overlay shown in the diagnostic error entry, guard the failing reference, and re-run `npm run lint` and `npm run build`.'
      );
    }
  }
  if (activeBlockers.some((b) => /pc bridge/i.test(b))) {
    fixLines.push(
      '- **Restore PC Bridge & Live Code Auditing:** Start `companion/jarvis_os_bridge.py` (v4.3+) on your Windows PC and confirm the Bridge URL/token in Settings → Local PC Bridge.'
    );
  }
  if (activeBlockers.some((b) => /piper|offline voice/i.test(b))) {
    fixLines.push(
      '- **Cache Offline Voice Pack:** Open Settings → Voice Engine and download the Offline Piper voice pack (`hi_IN-pratham-medium`) for zero-latency offline replies.'
    );
  }
  if (fixLines.length === 0) {
    fixLines.push(
      '- No urgent code fix required right now. For deeper file-level auditing from Chat, ask JARVIS to inspect a specific module path (strictly read-only).'
    );
  }

  // Section 4: Recommended Advanced Upgrades
  const upgradeLines: string[] = [];
  if (activeBlockers.some((b) => /pc bridge/i.test(b))) {
    upgradeLines.push(
      '- Connect **Local PC Bridge v4.3+** over LAN/Tailscale so Mobile APK sessions can also run strictly read-only live code searches and desktop automation.'
    );
  }
  if (isNativeApp()) {
    upgradeLines.push(
      '- Enable **Accessibility Screen Vision** & **Persistent Native Backup** in Settings so multi-step app navigation guides survive WebView storage resets.'
    );
  } else {
    upgradeLines.push(
      '- Use **Chat mode** when auditing complex multi-file flows so JARVIS can chain read-only `search` and bounded `read_slice` lookups with exact `file:line` references.'
    );
  }
  upgradeLines.push(
    '- Add targeted unit/smoke checks for any critical tool you extend in `src/lib/automationBridge.ts` and keep `src/data/jarvisBlueprint.ts` synchronized via `verifyBlueprintToolParity()`.'
  );

  const headerContext = userUtterance?.trim()
    ? `> **Voice Diagnostic Report** — _"${userUtterance.trim().slice(0, 140)}"_\n\n`
    : '> **Voice Diagnostic Report** _(Strictly Read-Only Telemetry)_\n\n';

  return [
    headerContext,
    '### 1. System Health & Detected Bugs',
    ...healthLines,
    '',
    '### 2. Active Blockers & Limitations',
    ...blockerLines,
    '',
    '### 3. Exact Fix Blueprint (Manual / AI-Studio Ready)',
    ...fixLines,
    '',
    '### 4. Recommended Advanced Upgrades',
    ...upgradeLines,
  ].join('\n');
}

