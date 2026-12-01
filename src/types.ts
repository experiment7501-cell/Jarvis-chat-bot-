export interface GroundingSource {
  uri: string;
  title: string;
}

export type MemoryCategory =
  | 'user_profile'
  | 'preferences'
  | 'habits_routines'
  | 'facts'
  | 'corrections';

export interface MemoryItem {
  id: string;
  category: MemoryCategory;
  content: string;
  importance: number; // 1 (low) to 5 (critical)
  createdAt: number;
  updatedAt: number;
}

export type AutomationTier = 'web' | 'android' | 'pc_bridge';

export type AutomationStatus =
  | 'pending_confirm'
  | 'running'
  | 'success'
  | 'error'
  | 'cancelled';

export interface AutomationLogEntry {
  id: string;
  action: string;
  tier: AutomationTier;
  params: Record<string, unknown>;
  status: AutomationStatus;
  summary: string;
  timestamp: number;
}

export interface ActiveTimerItem {
  id: string;
  label: string;
  endsAt: number;
  durationSeconds: number;
  completed?: boolean;
}

export interface Message {
  id: string;
  role: 'user' | 'ai' | 'system';
  text: string;
  timestamp: number;
  imagePreview?: string;
  embedding?: number[];
  groundingUrls?: GroundingSource[];
  automationLogs?: AutomationLogEntry[];
  isError?: boolean;
}

export interface AppSettings {
  webSearch: boolean;
  memory: boolean;
  hardwareTools: boolean;
  spokenReplies: boolean;
  haptics: boolean;
  wakeWord: boolean;
}

export interface ToolCallItem {
  id?: string;
  name?: string;
  args?: Record<string, unknown>;
}

export interface ChatContentPart {
  text?: string;
  inlineData?: { data: string; mimeType: string };
  functionCall?: { id?: string; name?: string; args?: Record<string, unknown> };
  functionResponse?: { id?: string; name: string; response: Record<string, unknown> };
  [key: string]: unknown;
}

export interface ChatContentTurn {
  role: 'user' | 'model';
  parts: ChatContentPart[];
}
