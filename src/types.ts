export interface GroundingSource {
  uri: string;
  title: string;
}

export interface Message {
  id: string;
  role: 'user' | 'ai' | 'system';
  text: string;
  timestamp: number;
  imagePreview?: string;
  embedding?: number[];
  groundingUrls?: GroundingSource[];
  isError?: boolean;
}

export interface AppSettings {
  webSearch: boolean;
  memory: boolean;
  hardwareTools: boolean;
  spokenReplies: boolean;
  haptics: boolean;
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
