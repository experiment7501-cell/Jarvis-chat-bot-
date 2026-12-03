import { clearGoogleAccessToken, getGoogleAccessToken } from './firebaseAuth';
import { isNativeApp } from './apiConfig';
import {
  listNativePhonebookContacts,
  requestNativeContactsPermission,
  searchNativePhonebookContacts,
  type NativePhonebookContact,
} from './automationBridge';
import {
  evaluateContactResolution,
  findLearnedContactAlias,
  learnContactAlias,
  rankContactsForQuery,
  type ContactMatchKind,
  type ContactResolutionDecision,
  type RankedContact,
} from './contactMatcher';

const PEOPLE_API_BASE = 'https://people.googleapis.com/v1';

export interface ContactPhone {
  value: string;
  type?: string;
}

export interface ContactEmail {
  value: string;
  type?: string;
}

export interface ContactRecord {
  resourceName: string;
  etag?: string;
  displayName: string;
  givenName: string;
  familyName: string;
  phones: ContactPhone[];
  emails: ContactEmail[];
  organization?: string;
  jobTitle?: string;
  address?: string;
  birthday?: string;
  photoUrl?: string;
  source: 'contacts' | 'other' | 'local' | 'device';
  matchScore?: number;
  matchKind?: ContactMatchKind;
  matchedAlias?: string;
}

const STORAGE_LOCAL_CONTACTS_KEY = 'jarvis_local_contacts_v1';
const GOOGLE_CACHE_TTL_MS = 3 * 60 * 1000;
let googleContactsCache: { fetchedAt: number; contacts: ContactRecord[] } | null = null;

function invalidateGoogleContactsCache(): void {
  googleContactsCache = null;
}

export interface ContactWriteInput {
  givenName: string;
  familyName?: string;
  phone?: string;
  email?: string;
  organization?: string;
  jobTitle?: string;
}

export interface UserProfileRecord {
  displayName: string;
  email?: string;
  phone?: string;
  address?: string;
  birthday?: string;
  organization?: string;
  photoUrl?: string;
}

export class ContactsAuthError extends Error {
  code: 'not_signed_in' | 'token_expired';

  constructor(code: 'not_signed_in' | 'token_expired', message: string) {
    super(message);
    this.name = 'ContactsAuthError';
    this.code = code;
  }
}

interface RawPerson {
  resourceName?: string;
  etag?: string;
  names?: Array<{ displayName?: string; givenName?: string; familyName?: string }>;
  phoneNumbers?: Array<{ value?: string; canonicalForm?: string; formattedType?: string; type?: string }>;
  emailAddresses?: Array<{ value?: string; formattedType?: string; type?: string }>;
  organizations?: Array<{ name?: string; title?: string }>;
  addresses?: Array<{ formattedValue?: string }>;
  birthdays?: Array<{ text?: string; date?: { year?: number; month?: number; day?: number } }>;
  photos?: Array<{ url?: string; default?: boolean }>;
}

function normalizePerson(raw: RawPerson, source: 'contacts' | 'other' = 'contacts'): ContactRecord {
  const primaryName = raw.names?.[0];
  const givenName = (primaryName?.givenName || '').trim();
  const familyName = (primaryName?.familyName || '').trim();
  const phones: ContactPhone[] = (raw.phoneNumbers || [])
    .filter((p) => Boolean(p.value?.trim()))
    .map((p) => ({
      value: (p.value || '').trim(),
      type: p.formattedType || p.type || undefined,
    }));
  const emails: ContactEmail[] = (raw.emailAddresses || [])
    .filter((e) => Boolean(e.value?.trim()))
    .map((e) => ({
      value: (e.value || '').trim(),
      type: e.formattedType || e.type || undefined,
    }));

  const displayName =
    (primaryName?.displayName || '').trim() ||
    [givenName, familyName].filter(Boolean).join(' ') ||
    phones[0]?.value ||
    emails[0]?.value ||
    'Unnamed Contact';

  const org = raw.organizations?.[0];
  const addr = raw.addresses?.[0]?.formattedValue?.trim();
  const bday = raw.birthdays?.[0];
  let birthday: string | undefined;
  if (bday?.text) {
    birthday = bday.text;
  } else if (bday?.date?.month && bday?.date?.day) {
    const m = String(bday.date.month).padStart(2, '0');
    const d = String(bday.date.day).padStart(2, '0');
    birthday = bday.date.year ? `${bday.date.year}-${m}-${d}` : `${m}-${d}`;
  }

  const photo = raw.photos?.find((p) => p.url && !p.default) || raw.photos?.[0];

  return {
    resourceName: raw.resourceName || '',
    etag: raw.etag,
    displayName,
    givenName: givenName || displayName.split(' ')[0] || '',
    familyName,
    phones,
    emails,
    organization: org?.name?.trim() || undefined,
    jobTitle: org?.title?.trim() || undefined,
    address: addr || undefined,
    birthday,
    photoUrl: photo?.url || undefined,
    source,
  };
}

async function peopleApiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getGoogleAccessToken();
  if (!token) {
    throw new ContactsAuthError(
      'not_signed_in',
      'Sign in with Google Contacts to access your contacts.'
    );
  }

  const res = await fetch(`${PEOPLE_API_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init.headers || {}),
    },
  });

  if (res.status === 401) {
    clearGoogleAccessToken();
    throw new ContactsAuthError(
      'token_expired',
      'Your Google Contacts session expired. Please sign in again.'
    );
  }

  if (!res.ok) {
    const errPayload = (await res.json().catch(() => null)) as {
      error?: { message?: string };
    } | null;
    throw new Error(
      errPayload?.error?.message || `Google Contacts request failed (HTTP ${res.status}).`
    );
  }

  if (res.status === 204) {
    return {} as T;
  }

  return (await res.json()) as T;
}

export async function fetchMyGoogleProfile(): Promise<UserProfileRecord> {
  const fields =
    'names,emailAddresses,phoneNumbers,addresses,birthdays,organizations,photos';
  const raw = await peopleApiFetch<RawPerson>(`/people/me?personFields=${fields}`);
  const normalized = normalizePerson(raw, 'contacts');
  return {
    displayName: normalized.displayName,
    email: normalized.emails[0]?.value,
    phone: normalized.phones[0]?.value,
    address: normalized.address,
    birthday: normalized.birthday,
    organization: normalized.organization,
    photoUrl: normalized.photoUrl,
  };
}

export async function listGoogleContacts(pageSize = 100): Promise<ContactRecord[]> {
  const fields =
    'names,emailAddresses,phoneNumbers,addresses,birthdays,organizations,photos';
  const clampedSize = Math.min(500, Math.max(10, pageSize));
  const data = await peopleApiFetch<{ connections?: RawPerson[] }>(
    `/people/me/connections?personFields=${fields}&pageSize=${clampedSize}&sortOrder=FIRST_NAME_ASCENDING`
  );
  const normalized = (data.connections || []).map((p) => normalizePerson(p, 'contacts'));
  if (clampedSize >= 200) {
    googleContactsCache = { fetchedAt: Date.now(), contacts: normalized };
  }
  return normalized;
}

async function getCachedGoogleContactsForFuzzyScan(): Promise<ContactRecord[]> {
  if (googleContactsCache && Date.now() - googleContactsCache.fetchedAt < GOOGLE_CACHE_TTL_MS) {
    return googleContactsCache.contacts;
  }
  const all = await listGoogleContacts(500);
  googleContactsCache = { fetchedAt: Date.now(), contacts: all };
  return all;
}

export async function searchGoogleContacts(rawQuery: string): Promise<ContactRecord[]> {
  const query = rawQuery.trim();
  if (!query) {
    return listGoogleContacts(50);
  }

  const learnedAlias = findLearnedContactAlias(query);
  const apiQuery = learnedAlias?.targetDisplayName || query;
  const readMask = 'names,emailAddresses,phoneNumbers,addresses,organizations,photos';
  const encoded = encodeURIComponent(apiQuery);

  const [primaryRes, otherRes] = await Promise.allSettled([
    peopleApiFetch<{ results?: Array<{ person?: RawPerson }> }>(
      `/people:searchContacts?query=${encoded}&readMask=${readMask}&pageSize=20`
    ),
    peopleApiFetch<{ results?: Array<{ person?: RawPerson }> }>(
      `/otherContacts:search?query=${encoded}&readMask=names,emailAddresses,phoneNumbers,photos&pageSize=10`
    ),
  ]);

  const combined: ContactRecord[] = [];
  const seen = new Set<string>();

  if (primaryRes.status === 'fulfilled') {
    for (const item of primaryRes.value.results || []) {
      if (item.person?.resourceName && !seen.has(item.person.resourceName)) {
        seen.add(item.person.resourceName);
        combined.push(normalizePerson(item.person, 'contacts'));
      }
    }
  } else if (primaryRes.reason instanceof ContactsAuthError) {
    throw primaryRes.reason;
  }

  if (otherRes.status === 'fulfilled') {
    for (const item of otherRes.value.results || []) {
      if (item.person?.resourceName && !seen.has(item.person.resourceName)) {
        seen.add(item.person.resourceName);
        combined.push(normalizePerson(item.person, 'other'));
      }
    }
  }

  // Phonetic + fuzzy scan over cached Google connections whenever server search misses alternate spellings
  // (e.g. spoken "Prabhat" vs saved "Provat") or returns no strong direct match.
  const rankedDirect = rankContactsForQuery(combined, query);
  const hasStrongDirect = rankedDirect.some((c) => c.matchScore >= 86);
  if (!hasStrongDirect) {
    try {
      const all = await getCachedGoogleContactsForFuzzyScan();
      for (const item of all) {
        if (!seen.has(item.resourceName)) {
          seen.add(item.resourceName);
          combined.push(item);
        }
      }
    } catch {
      // Keep whatever direct results we have
    }
  }

  return rankContactsForQuery(combined, query);
}

export async function createGoogleContact(input: ContactWriteInput): Promise<ContactRecord> {
  const payload: Record<string, unknown> = {
    names: [
      {
        givenName: input.givenName.trim(),
        ...(input.familyName?.trim() ? { familyName: input.familyName.trim() } : {}),
      },
    ],
  };

  if (input.phone?.trim()) {
    payload.phoneNumbers = [{ value: input.phone.trim(), type: 'mobile' }];
  }
  if (input.email?.trim()) {
    payload.emailAddresses = [{ value: input.email.trim(), type: 'home' }];
  }
  if (input.organization?.trim() || input.jobTitle?.trim()) {
    payload.organizations = [
      {
        ...(input.organization?.trim() ? { name: input.organization.trim() } : {}),
        ...(input.jobTitle?.trim() ? { title: input.jobTitle.trim() } : {}),
      },
    ];
  }

  const created = await peopleApiFetch<RawPerson>('/people:createContact', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  invalidateGoogleContactsCache();
  return normalizePerson(created, 'contacts');
}

export async function updateGoogleContact(
  resourceName: string,
  etag: string | undefined,
  input: ContactWriteInput
): Promise<ContactRecord> {
  if (!/^people\/[a-zA-Z0-9._-]+$/.test(resourceName)) {
    throw new Error('Invalid contact resource identifier.');
  }

  const updateFields = ['names', 'phoneNumbers', 'emailAddresses', 'organizations'];
  const payload: Record<string, unknown> = {
    ...(etag ? { etag } : {}),
    names: [
      {
        givenName: input.givenName.trim(),
        ...(input.familyName?.trim() ? { familyName: input.familyName.trim() } : {}),
      },
    ],
    phoneNumbers: input.phone?.trim() ? [{ value: input.phone.trim(), type: 'mobile' }] : [],
    emailAddresses: input.email?.trim() ? [{ value: input.email.trim(), type: 'home' }] : [],
    organizations:
      input.organization?.trim() || input.jobTitle?.trim()
        ? [
            {
              ...(input.organization?.trim() ? { name: input.organization.trim() } : {}),
              ...(input.jobTitle?.trim() ? { title: input.jobTitle.trim() } : {}),
            },
          ]
        : [],
  };

  const updated = await peopleApiFetch<RawPerson>(
    `/${resourceName}:updateContact?updatePersonFields=${updateFields.join(',')}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }
  );
  invalidateGoogleContactsCache();
  return normalizePerson(updated, 'contacts');
}

export async function deleteGoogleContact(resourceName: string): Promise<void> {
  if (!/^people\/[a-zA-Z0-9._-]+$/.test(resourceName)) {
    throw new Error('Invalid contact resource identifier.');
  }
  await peopleApiFetch(`/${resourceName}:deleteContact`, {
    method: 'DELETE',
  });
  invalidateGoogleContactsCache();
}

// ============================================================================
// Zero-Login On-Device Contacts Vault + Android Chrome Contact Picker API
// Works immediately on Android Chrome PWA without Firebase Auth domain setup,
// and merges seamlessly with Google Contacts when signed in.
// ============================================================================

interface BrowserPickedContact {
  name?: string[];
  tel?: string[];
  email?: string[];
}

interface NavigatorContactsManager {
  select: (
    properties: Array<'name' | 'tel' | 'email'>,
    options?: { multiple?: boolean }
  ) => Promise<BrowserPickedContact[]>;
}

export class ContactsTopFrameError extends Error {
  constructor(message = 'Direct phone picker requires a top-level browser tab.') {
    super(message);
    this.name = 'ContactsTopFrameError';
  }
}

export function isTopLevelWindow(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return window.self === window.top;
  } catch {
    // Accessing window.top across cross-origin frames throws SecurityError
    return false;
  }
}

export function isEmbeddedIframe(): boolean {
  return !isTopLevelWindow();
}

export function hasWebContactPickerApi(): boolean {
  if (typeof navigator === 'undefined') return false;
  const contactsApi = (navigator as Navigator & { contacts?: NavigatorContactsManager }).contacts;
  return Boolean(contactsApi && typeof contactsApi.select === 'function');
}

export type PhoneContactImportMode = 'native_android' | 'web_picker' | 'vcf_file';

export function getPhoneContactImportMode(): PhoneContactImportMode {
  if (isNativeApp()) return 'native_android';
  if (hasWebContactPickerApi() && isTopLevelWindow()) return 'web_picker';
  return 'vcf_file';
}

export function isPhoneContactPickerSupported(): boolean {
  // Always supported via Native Android Phonebook, Web Contact Picker (top frame), or .vcf/.csv file import
  return true;
}

export function getLocalContacts(): ContactRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_LOCAL_CONTACTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is ContactRecord =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof (item as ContactRecord).resourceName === 'string' &&
          typeof (item as ContactRecord).displayName === 'string'
      )
      .map((item) => ({ ...item, source: 'local' as const }))
      .sort((a, b) => a.displayName.localeCompare(b.displayName));
  } catch {
    return [];
  }
}

function persistLocalContacts(contacts: ContactRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_LOCAL_CONTACTS_KEY, JSON.stringify(contacts));
  } catch {
    // ignore storage quota errors
  }
}

export function saveLocalContact(
  input: ContactWriteInput,
  existingResourceName?: string
): ContactRecord {
  const givenName = input.givenName.trim();
  const familyName = (input.familyName || '').trim();
  const displayName = [givenName, familyName].filter(Boolean).join(' ') || 'Unnamed Contact';
  const phone = (input.phone || '').trim();
  const email = (input.email || '').trim();
  const organization = (input.organization || '').trim() || undefined;
  const jobTitle = (input.jobTitle || '').trim() || undefined;

  const resourceName =
    existingResourceName && existingResourceName.startsWith('local/')
      ? existingResourceName
      : `local/${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  const record: ContactRecord = {
    resourceName,
    displayName,
    givenName: givenName || displayName.split(' ')[0] || '',
    familyName,
    phones: phone ? [{ value: phone, type: 'mobile' }] : [],
    emails: email ? [{ value: email, type: 'home' }] : [],
    organization,
    jobTitle,
    source: 'local',
  };

  const current = getLocalContacts();
  const existsIdx = current.findIndex((c) => c.resourceName === resourceName);
  const next =
    existsIdx >= 0
      ? current.map((c, idx) => (idx === existsIdx ? record : c))
      : [record, ...current];
  next.sort((a, b) => a.displayName.localeCompare(b.displayName));
  persistLocalContacts(next);
  return record;
}

export function deleteLocalContact(resourceName: string): void {
  const next = getLocalContacts().filter((c) => c.resourceName !== resourceName);
  persistLocalContacts(next);
}

function normalizePhoneDigits(phone: string): string {
  return phone.replace(/[^\d]/g, '').slice(-10);
}

function mergePickedContactsIntoLocalVault(
  items: Array<{ name: string; phones: string[]; emails?: string[]; organization?: string }>
): { imported: number; contacts: ContactRecord[] } {
  const existing = getLocalContacts();
  const seenPhones = new Set<string>();
  const seenNames = new Set<string>();

  for (const c of existing) {
    seenNames.add(c.displayName.trim().toLowerCase());
    for (const p of c.phones) {
      const d = normalizePhoneDigits(p.value);
      if (d) seenPhones.add(d);
    }
  }

  let imported = 0;
  const added: ContactRecord[] = [];

  for (const item of items) {
    const rawName = (item.name || '').trim();
    const phones: ContactPhone[] = (item.phones || [])
      .map((v) => String(v || '').trim())
      .filter(Boolean)
      .map((value) => ({ value, type: 'mobile' }));
    const emails: ContactEmail[] = (item.emails || [])
      .map((v) => String(v || '').trim())
      .filter(Boolean)
      .map((value) => ({ value, type: 'home' }));

    const displayName = rawName || phones[0]?.value || emails[0]?.value || '';
    if (!displayName) continue;

    const primaryDigits = phones[0]?.value ? normalizePhoneDigits(phones[0].value) : '';
    const lowerName = displayName.toLowerCase();
    if ((primaryDigits && seenPhones.has(primaryDigits)) || (!primaryDigits && seenNames.has(lowerName))) {
      continue;
    }

    const parts = displayName.split(/\s+/);
    const givenName = parts[0] || displayName;
    const familyName = parts.slice(1).join(' ');

    added.push({
      resourceName: `local/${Date.now()}_${Math.random().toString(36).slice(2, 7)}_${imported}`,
      displayName,
      givenName,
      familyName,
      phones,
      emails,
      organization: item.organization?.trim() || undefined,
      source: 'local',
    });

    if (primaryDigits) seenPhones.add(primaryDigits);
    seenNames.add(lowerName);
    imported += 1;
  }

  const merged = [...added, ...existing].sort((a, b) =>
    a.displayName.localeCompare(b.displayName)
  );
  persistLocalContacts(merged);
  return { imported, contacts: merged };
}

function decodeQuotedPrintable(input: string): string {
  const unfolded = input.replace(/=\r?\n/g, '');
  const bytes: number[] = [];
  for (let i = 0; i < unfolded.length; i++) {
    if (unfolded[i] === '=' && i + 2 < unfolded.length && /^[0-9A-Fa-f]{2}$/.test(unfolded.slice(i + 1, i + 3))) {
      bytes.push(parseInt(unfolded.slice(i + 1, i + 3), 16));
      i += 2;
    } else {
      bytes.push(unfolded.charCodeAt(i));
    }
  }
  try {
    return new TextDecoder('utf-8').decode(new Uint8Array(bytes));
  } catch {
    return unfolded;
  }
}

function parseVcfContent(rawText: string): Array<{
  name: string;
  phones: string[];
  emails: string[];
  organization?: string;
}> {
  // Unfold RFC 6350 continuation lines (CRLF + space/tab)
  const unfolded = rawText.replace(/\r\n[ \t]/g, '').replace(/\n[ \t]/g, '');
  const cards = unfolded.split(/BEGIN:VCARD/i).slice(1);
  const parsed: Array<{ name: string; phones: string[]; emails: string[]; organization?: string }> = [];

  for (const card of cards) {
    const lines = card.split(/\r?\n/);
    let fullName = '';
    let structuredName = '';
    let org = '';
    const phones: string[] = [];
    const emails: string[] = [];

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || /^END:VCARD/i.test(line)) continue;
      const colonIdx = line.indexOf(':');
      if (colonIdx <= 0) continue;

      const meta = line.slice(0, colonIdx).toUpperCase();
      let val = line.slice(colonIdx + 1).trim();
      if (!val) continue;

      if (meta.includes('ENCODING=QUOTED-PRINTABLE')) {
        val = decodeQuotedPrintable(val).trim();
      }
      val = val.replace(/\\,/g, ',').replace(/\\;/g, ';').replace(/\\n/gi, ' ').trim();

      const key = meta.split(';')[0].replace(/^ITEM\d+\./i, '');
      if (key === 'FN') {
        fullName = val;
      } else if (key === 'N' && !structuredName) {
        const parts = val.split(';').map((p) => p.trim());
        const composed = [parts[1], parts[2], parts[0]].filter(Boolean).join(' ').trim();
        if (composed) structuredName = composed;
      } else if (key === 'TEL') {
        const cleanPhone = val.replace(/^tel:/i, '').trim();
        if (cleanPhone && !phones.includes(cleanPhone)) phones.push(cleanPhone);
      } else if (key === 'EMAIL') {
        if (val && !emails.includes(val)) emails.push(val);
      } else if (key === 'ORG' && !org) {
        org = val.split(';')[0].trim();
      }
    }

    const name = fullName || structuredName || phones[0] || emails[0] || '';
    if (name && (phones.length > 0 || emails.length > 0 || fullName || structuredName)) {
      parsed.push({ name, phones, emails, organization: org || undefined });
    }
  }
  return parsed;
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function parseCsvContacts(rawText: string): Array<{
  name: string;
  phones: string[];
  emails: string[];
  organization?: string;
}> {
  const lines = rawText
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];

  const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
  const findCol = (patterns: RegExp[]) =>
    headers.findIndex((h) => patterns.some((re) => re.test(h)));

  const fullNameIdx = findCol([/^name$/, /^full\s*name$/, /^display\s*name$/]);
  const firstIdx = findCol([/^first\s*name$/, /^given\s*name$/]);
  const lastIdx = findCol([/^last\s*name$/, /^family\s*name$/]);
  const orgIdx = findCol([/^organization/, /^company/]);
  const phoneCols = headers
    .map((h, i) => (/phone|mobile|tel/.test(h) && !/type|label/.test(h) ? i : -1))
    .filter((i) => i >= 0);
  const emailCols = headers
    .map((h, i) => (/e-?mail/.test(h) && !/type|label/.test(h) ? i : -1))
    .filter((i) => i >= 0);

  const parsed: Array<{ name: string; phones: string[]; emails: string[]; organization?: string }> = [];
  for (const rowLine of lines.slice(1)) {
    const cols = parseCsvLine(rowLine);
    const name =
      (fullNameIdx >= 0 ? cols[fullNameIdx] : '') ||
      [firstIdx >= 0 ? cols[firstIdx] : '', lastIdx >= 0 ? cols[lastIdx] : '']
        .filter(Boolean)
        .join(' ')
        .trim();
    const phones = phoneCols
      .map((i) => cols[i] || '')
      .flatMap((v) => v.split(':::'))
      .map((v) => v.trim())
      .filter(Boolean);
    const emails = emailCols
      .map((i) => cols[i] || '')
      .flatMap((v) => v.split(':::'))
      .map((v) => v.trim())
      .filter(Boolean);
    const org = orgIdx >= 0 ? cols[orgIdx]?.trim() : undefined;

    if (name || phones.length > 0 || emails.length > 0) {
      parsed.push({
        name: name || phones[0] || emails[0] || '',
        phones,
        emails,
        organization: org || undefined,
      });
    }
  }
  return parsed;
}

export async function importContactsFromFile(file: File): Promise<{
  imported: number;
  totalParsed: number;
  contacts: ContactRecord[];
}> {
  const text = await file.text();
  const isVcf =
    /\.vcf$|\.vcard$/i.test(file.name) ||
    /BEGIN:VCARD/i.test(text);

  const items = isVcf ? parseVcfContent(text) : parseCsvContacts(text);
  if (items.length === 0) {
    throw new Error('No readable contacts found in that file. Export a .vcf or .csv file from your Contacts app.');
  }

  const res = mergePickedContactsIntoLocalVault(items);
  return {
    imported: res.imported,
    totalParsed: items.length,
    contacts: res.contacts,
  };
}

export async function importFromPhoneContactPicker(): Promise<{
  imported: number;
  contacts: ContactRecord[];
  source: PhoneContactImportMode;
}> {
  // 1. Native Android APK — read directly from Android Device Phonebook
  if (isNativeApp()) {
    const granted = await requestNativeContactsPermission();
    if (!granted) {
      throw new Error('Allow Contacts permission on your phone so JARVIS can read your phonebook.');
    }
    const nativeList = await listNativePhonebookContacts(200);
    const mapped = nativeList.contacts.map((c) => ({
      name: c.displayName,
      phones: c.phones || [],
      emails: [],
    }));
    const res = mergePickedContactsIntoLocalVault(mapped);
    return { ...res, source: 'native_android' };
  }

  // 2. Embedded preview iframe — Chrome blocks navigator.contacts.select() outside the top frame
  if (isEmbeddedIframe()) {
    throw new ContactsTopFrameError();
  }

  if (!hasWebContactPickerApi()) {
    throw new ContactsTopFrameError('Use a .vcf or .csv contact export file on this browser.');
  }

  try {
    const contactsApi = (navigator as Navigator & { contacts: NavigatorContactsManager }).contacts;
    const picked = await contactsApi.select(['name', 'tel', 'email'], { multiple: true });
    const mapped = (picked || []).map((item) => ({
      name: (item.name?.[0] || '').trim(),
      phones: (item.tel || []).map((v) => String(v || '').trim()).filter(Boolean),
      emails: (item.email || []).map((v) => String(v || '').trim()).filter(Boolean),
    }));
    const res = mergePickedContactsIntoLocalVault(mapped);
    return { ...res, source: 'web_picker' };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (/top\s*frame|SecurityError|InvalidStateError|NotAllowedError/i.test(msg)) {
      throw new ContactsTopFrameError();
    }
    throw err;
  }
}

function mergeContactsLists(
  primary: ContactRecord[],
  secondary: ContactRecord[],
  sortAlphabetically = true
): ContactRecord[] {
  const result: ContactRecord[] = [];
  const seenResource = new Set<string>();
  const seenKey = new Set<string>();

  const pushIfUnique = (contact: ContactRecord) => {
    if (seenResource.has(contact.resourceName)) return;
    const primaryDigits = contact.phones[0]?.value
      ? normalizePhoneDigits(contact.phones[0].value)
      : '';
    const dedupeKey = `${contact.displayName.trim().toLowerCase()}|${primaryDigits}`;
    if (seenKey.has(dedupeKey)) return;
    seenResource.add(contact.resourceName);
    seenKey.add(dedupeKey);
    result.push(contact);
  };

  for (const c of primary) pushIfUnique(c);
  for (const c of secondary) pushIfUnique(c);
  return sortAlphabetically
    ? result.sort((a, b) => a.displayName.localeCompare(b.displayName))
    : result;
}

function filterContactsLocally(list: ContactRecord[], rawQuery: string): ContactRecord[] {
  const trimmed = rawQuery.trim();
  if (!trimmed) return list;
  return rankContactsForQuery(list, trimmed);
}

function mapNativePhonebookContact(c: NativePhonebookContact): ContactRecord {
  const parts = (c.displayName || '').trim().split(/\s+/);
  return {
    resourceName: `device/${c.id}`,
    displayName: c.displayName || c.phones[0] || 'Unnamed Contact',
    givenName: parts[0] || c.displayName || '',
    familyName: parts.slice(1).join(' '),
    phones: (c.phones || []).map((value) => ({ value, type: 'mobile' })),
    emails: [],
    source: 'device',
  };
}

export async function listAllAvailableContacts(pageSize = 150): Promise<ContactRecord[]> {
  const local = getLocalContacts();
  const hasGoogleToken = Boolean(getGoogleAccessToken());

  let deviceContacts: ContactRecord[] = [];
  if (isNativeApp()) {
    const nativeRes = await listNativePhonebookContacts(Math.min(100, pageSize));
    deviceContacts = nativeRes.contacts.map(mapNativePhonebookContact);
  }

  const baseLocalAndDevice = mergeContactsLists(deviceContacts, local);

  if (!hasGoogleToken) {
    if (baseLocalAndDevice.length > 0) return baseLocalAndDevice;
    throw new ContactsAuthError(
      'not_signed_in',
      isNativeApp()
        ? 'Allow Contacts permission in Settings → Android Permissions so JARVIS can read your phonebook.'
        : 'Import phone contacts or sign in with Google Contacts so JARVIS can find numbers.'
    );
  }

  try {
    const google = await listGoogleContacts(pageSize);
    return mergeContactsLists(google, baseLocalAndDevice);
  } catch (err) {
    if (baseLocalAndDevice.length > 0) return baseLocalAndDevice;
    throw err;
  }
}

export async function searchAllAvailableContacts(
  rawQuery: string
): Promise<Array<RankedContact<ContactRecord>>> {
  const trimmed = rawQuery.trim();
  const learnedAlias = findLearnedContactAlias(trimmed);
  const local = getLocalContacts();
  const localMatches = filterContactsLocally(local, trimmed);
  const hasGoogleToken = Boolean(getGoogleAccessToken());

  let deviceMatches: ContactRecord[] = [];
  let devicePermissionRequired = false;
  if (isNativeApp()) {
    const effectiveNativeQuery = learnedAlias?.targetDisplayName || trimmed;
    const nativeRes = await searchNativePhonebookContacts(effectiveNativeQuery, 25);
    devicePermissionRequired = Boolean(nativeRes.permissionRequired);
    deviceMatches = nativeRes.contacts.map(mapNativePhonebookContact);

    // If alias query differed from raw query, also gather raw-query native candidates
    if (
      !devicePermissionRequired &&
      learnedAlias &&
      learnedAlias.targetDisplayName.toLowerCase() !== trimmed.toLowerCase()
    ) {
      const rawNativeRes = await searchNativePhonebookContacts(trimmed, 15);
      deviceMatches = mergeContactsLists(
        deviceMatches,
        rawNativeRes.contacts.map(mapNativePhonebookContact),
        false
      );
    }

    // Fallback scan over phonebook list if native search returned empty (e.g. older APK before Java phonetic update)
    if (!devicePermissionRequired && deviceMatches.length === 0 && trimmed.length >= 2) {
      const allNative = await listNativePhonebookContacts(300);
      deviceMatches = allNative.contacts.map(mapNativePhonebookContact);
    }
  }

  const combinedLocal = mergeContactsLists(deviceMatches, localMatches, false);

  if (!hasGoogleToken) {
    const rankedLocal = rankContactsForQuery(combinedLocal, trimmed);
    if (rankedLocal.length > 0) return rankedLocal;
    if (isNativeApp() && !devicePermissionRequired) {
      return [];
    }
    if (local.length > 0) return [];
    throw new ContactsAuthError(
      'not_signed_in',
      isNativeApp()
        ? 'Allow Contacts permission in Settings → Android Permissions so JARVIS can search your phonebook.'
        : 'Import phone contacts or sign in with Google Contacts so JARVIS can search contacts.'
    );
  }

  try {
    const googleMatches = await searchGoogleContacts(trimmed);
    const merged = mergeContactsLists(googleMatches, combinedLocal, false);
    return rankContactsForQuery(merged, trimmed);
  } catch (err) {
    const rankedLocal = rankContactsForQuery(combinedLocal, trimmed);
    if (rankedLocal.length > 0) return rankedLocal;
    throw err;
  }
}

export async function resolveContactForAction(
  rawQuery: string,
  options?: { requirePhone?: boolean; autoLearn?: boolean }
): Promise<ContactResolutionDecision<ContactRecord>> {
  const trimmed = rawQuery.trim();
  if (!trimmed) {
    return { mode: 'none', bestMatch: null, candidates: [] };
  }
  const ranked = await searchAllAvailableContacts(trimmed);
  const decision = evaluateContactResolution(ranked, {
    requirePhone: options?.requirePhone ?? true,
  });
  if (decision.mode === 'auto_proceed' && decision.bestMatch && options?.autoLearn !== false) {
    learnContactAlias(trimmed, decision.bestMatch);
  }
  return decision;
}
