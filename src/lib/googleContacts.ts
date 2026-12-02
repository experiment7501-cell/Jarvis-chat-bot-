import { clearGoogleAccessToken, getGoogleAccessToken } from './firebaseAuth';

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
  source: 'contacts' | 'other';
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
  const data = await peopleApiFetch<{ connections?: RawPerson[] }>(
    `/people/me/connections?personFields=${fields}&pageSize=${Math.min(
      500,
      Math.max(10, pageSize)
    )}&sortOrder=FIRST_NAME_ASCENDING`
  );
  return (data.connections || []).map((p) => normalizePerson(p, 'contacts'));
}

export async function searchGoogleContacts(rawQuery: string): Promise<ContactRecord[]> {
  const query = rawQuery.trim();
  if (!query) {
    return listGoogleContacts(50);
  }

  const readMask = 'names,emailAddresses,phoneNumbers,addresses,organizations,photos';
  const encoded = encodeURIComponent(query);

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

  // Fallback client-side filter over connections if Google's search index hasn't warmed up yet
  if (combined.length === 0) {
    const all = await listGoogleContacts(200);
    const needle = query.toLowerCase();
    return all.filter(
      (c) =>
        c.displayName.toLowerCase().includes(needle) ||
        c.phones.some((p) => p.value.toLowerCase().includes(needle)) ||
        c.emails.some((e) => e.value.toLowerCase().includes(needle)) ||
        (c.organization && c.organization.toLowerCase().includes(needle))
    );
  }

  return combined;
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
  return normalizePerson(updated, 'contacts');
}

export async function deleteGoogleContact(resourceName: string): Promise<void> {
  if (!/^people\/[a-zA-Z0-9._-]+$/.test(resourceName)) {
    throw new Error('Invalid contact resource identifier.');
  }
  await peopleApiFetch(`/${resourceName}:deleteContact`, {
    method: 'DELETE',
  });
}
