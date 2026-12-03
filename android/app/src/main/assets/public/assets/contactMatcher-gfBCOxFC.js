const STORAGE_ALIASES_KEY = "jarvis_contact_aliases_v1";
const MAX_STORED_ALIASES = 120;
const HONORIFIC_NOISE_TOKENS = /* @__PURE__ */ new Set([
  "da",
  "di",
  "dada",
  "didi",
  "bhai",
  "bhaiya",
  "vai",
  "ji",
  "sir",
  "madam",
  "mam",
  "maam",
  "bro",
  "boss",
  "uncle",
  "aunty",
  "aunt",
  "mr",
  "mrs",
  "ms",
  "dr",
  "office",
  "work",
  "home",
  "mobile",
  "personal",
  "new",
  "old",
  "alt",
  "jio",
  "airtel",
  "vi",
  "bsnl"
]);
function normalizePhoneDigitsLast10(raw) {
  const digits = String(raw || "").replace(/[^\d]/g, "");
  return digits.length > 10 ? digits.slice(-10) : digits;
}
function normalizeContactText(raw) {
  return String(raw || "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
}
function tokenizeContactName(raw) {
  const norm = normalizeContactText(raw);
  if (!norm) return [];
  return norm.split(" ").filter(Boolean);
}
function stripNoiseTokens(tokens) {
  const core = tokens.filter((t) => !HONORIFIC_NOISE_TOKENS.has(t));
  return core.length > 0 ? core : tokens;
}
function buildIndicPhoneticKeys(rawToken) {
  let s = normalizeContactText(rawToken).replace(/[^a-z]/g, "");
  if (!s) return { softKey: "", consonantKey: "" };
  s = s.replace(/chh?/g, "X");
  s = s.replace(/ksh/g, "ks").replace(/x/g, "ks");
  s = s.replace(/sh/g, "s");
  s = s.replace(/ph/g, "f");
  s = s.replace(/bh/g, "b");
  s = s.replace(/kh/g, "k");
  s = s.replace(/gh/g, "g");
  s = s.replace(/jh/g, "j");
  s = s.replace(/th/g, "t");
  s = s.replace(/dh/g, "d");
  s = s.replace(/rh/g, "r");
  s = s.replace(/ck/g, "k").replace(/q/g, "k");
  s = s.replace(/c(?=[eiy])/g, "s").replace(/c/g, "k");
  s = s.replace(/X/g, "c");
  s = s.replace(/[vw]/g, "b");
  s = s.replace(/z/g, "j");
  s = s.replace(/([a-z])h/g, "$1");
  s = s.replace(/(.)\1+/g, "$1");
  const softKey = s.replace(/[aou]+/g, "a").replace(/[eiy]+/g, "i").replace(/(.)\1+/g, "$1");
  let consonantKey = "";
  for (let i = 0; i < softKey.length; i++) {
    const ch = softKey[i];
    const isVowel = ch === "a" || ch === "i";
    if (i === 0 && isVowel) {
      consonantKey += "a";
    } else if (!isVowel) {
      consonantKey += ch;
    }
  }
  consonantKey = consonantKey.replace(/(.)\1+/g, "$1");
  return { softKey, consonantKey };
}
function damerauLevenshtein(a, b) {
  if (a === b) return 0;
  const la = a.length;
  const lb = b.length;
  if (la === 0) return lb;
  if (lb === 0) return la;
  const dp = Array.from({ length: la + 1 }, () => new Array(lb + 1).fill(0));
  for (let i = 0; i <= la; i++) dp[i][0] = i;
  for (let j = 0; j <= lb; j++) dp[0][j] = j;
  for (let i = 1; i <= la; i++) {
    for (let j = 1; j <= lb; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let val = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        val = Math.min(val, dp[i - 2][j - 2] + 1);
      }
      dp[i][j] = val;
    }
  }
  return dp[la][lb];
}
function normalizedSimilarity(a, b) {
  if (!a || !b) return 0;
  if (a === b) return 1;
  const maxLen = Math.max(a.length, b.length);
  const dist = damerauLevenshtein(a, b);
  return Math.max(0, 1 - dist / maxLen);
}
function scoreTokenPair(qTok, cTok) {
  if (!qTok || !cTok) return { score: 0, kind: "fuzzy" };
  if (qTok === cTok) return { score: 96, kind: "exact" };
  if (qTok.length >= 2 && cTok.startsWith(qTok)) {
    const ratio = qTok.length / cTok.length;
    return { score: Math.round(82 + ratio * 11), kind: "prefix" };
  }
  if (cTok.length >= 3 && qTok.startsWith(cTok)) {
    const ratio = cTok.length / qTok.length;
    if (ratio >= 0.6) {
      return { score: Math.round(74 + ratio * 12), kind: "prefix" };
    }
  }
  const qPh = buildIndicPhoneticKeys(qTok);
  const cPh = buildIndicPhoneticKeys(cTok);
  const rawSim = normalizedSimilarity(qTok, cTok);
  const softSim = normalizedSimilarity(qPh.softKey, cPh.softKey);
  const consSim = normalizedSimilarity(qPh.consonantKey, cPh.consonantKey);
  if (qPh.softKey.length >= 3 && qPh.softKey === cPh.softKey) {
    return {
      score: Math.min(93, Math.round(87 + rawSim * 6)),
      kind: "phonetic"
    };
  }
  if (qPh.consonantKey.length >= 3 && qPh.consonantKey === cPh.consonantKey && softSim >= 0.6) {
    return {
      score: Math.min(90, Math.round(81 + softSim * 8)),
      kind: "phonetic"
    };
  }
  if (qPh.consonantKey.length === 2 && qPh.consonantKey === cPh.consonantKey && qPh.softKey[0] === cPh.softKey[0] && softSim >= 0.72) {
    return {
      score: Math.min(86, Math.round(74 + softSim * 12)),
      kind: "phonetic"
    };
  }
  if (qPh.softKey.length >= 3 && cPh.softKey.length >= 3 && (cPh.softKey.startsWith(qPh.softKey) || qPh.softKey.startsWith(cPh.softKey))) {
    const ratio = Math.min(qPh.softKey.length, cPh.softKey.length) / Math.max(qPh.softKey.length, cPh.softKey.length);
    if (ratio >= 0.65) {
      return {
        score: Math.round(72 + ratio * 12),
        kind: "phonetic"
      };
    }
  }
  const softDist = damerauLevenshtein(qPh.softKey, cPh.softKey);
  const consDist = damerauLevenshtein(qPh.consonantKey, cPh.consonantKey);
  if (qPh.softKey.length >= 4 && cPh.softKey.length >= 4 && softDist <= 1 && consDist <= 1 && qPh.softKey[0] === cPh.softKey[0]) {
    return {
      score: Math.min(84, Math.round(74 + Math.max(softSim, consSim) * 10)),
      kind: "phonetic"
    };
  }
  const rawDist = damerauLevenshtein(qTok, cTok);
  const maxAllowedDist = qTok.length >= 7 ? 2 : qTok.length >= 4 ? 1 : 0;
  if (maxAllowedDist > 0 && rawDist <= maxAllowedDist && rawSim >= 0.66) {
    return {
      score: Math.round(64 + rawSim * 18),
      kind: "fuzzy"
    };
  }
  if (qTok.length >= 5 && cTok.length >= 5 && qPh.softKey[0] === cPh.softKey[0] && softSim >= 0.72 && consSim >= 0.7) {
    return {
      score: Math.round(62 + (softSim + consSim) / 2 * 18),
      kind: "fuzzy"
    };
  }
  if (qTok.length >= 3 && cTok.includes(qTok)) {
    return { score: 64, kind: "fuzzy" };
  }
  return { score: 0, kind: "fuzzy" };
}
function getStoredContactAliases() {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_ALIASES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item) => Boolean(item) && typeof item === "object" && typeof item.aliasKey === "string" && typeof item.targetDisplayName === "string"
    );
  } catch {
    return [];
  }
}
function persistContactAliases(aliases) {
  if (typeof window === "undefined") return;
  try {
    const bounded = [...aliases].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, MAX_STORED_ALIASES);
    localStorage.setItem(STORAGE_ALIASES_KEY, JSON.stringify(bounded));
  } catch {
  }
}
function findLearnedContactAlias(rawSpokenQuery) {
  const key = normalizeContactText(rawSpokenQuery);
  if (!key || /^\d+$/.test(key)) return null;
  const all = getStoredContactAliases();
  return all.find((a) => a.aliasKey === key) || null;
}
function learnContactAlias(rawSpokenQuery, contact) {
  var _a;
  const spokenLabel = String(rawSpokenQuery || "").trim();
  const aliasKey = normalizeContactText(spokenLabel);
  const targetNorm = normalizeContactText(contact.displayName);
  if (aliasKey.length < 3 || /^\d+$/.test(aliasKey)) return null;
  if (!targetNorm || aliasKey === targetNorm) return null;
  const primaryDigits = ((_a = contact.phones[0]) == null ? void 0 : _a.value) ? normalizePhoneDigitsLast10(contact.phones[0].value) : void 0;
  const existing = getStoredContactAliases();
  const prev = existing.find((a) => a.aliasKey === aliasKey);
  const nextEntry = {
    aliasKey,
    spokenLabel,
    targetDisplayName: contact.displayName,
    phoneDigits: primaryDigits || (prev == null ? void 0 : prev.phoneDigits),
    resourceName: contact.resourceName || (prev == null ? void 0 : prev.resourceName),
    updatedAt: Date.now(),
    hits: ((prev == null ? void 0 : prev.hits) || 0) + 1
  };
  const updated = [nextEntry, ...existing.filter((a) => a.aliasKey !== aliasKey)];
  persistContactAliases(updated);
  return nextEntry;
}
function removeContactAlias(aliasKey) {
  const normKey = normalizeContactText(aliasKey);
  const next = getStoredContactAliases().filter((a) => a.aliasKey !== normKey);
  persistContactAliases(next);
  return next;
}
function doesAliasMatchContact(alias, contact) {
  if (alias.resourceName && contact.resourceName && alias.resourceName === contact.resourceName) {
    return true;
  }
  if (alias.phoneDigits && alias.phoneDigits.length >= 7) {
    const hasPhone = contact.phones.some(
      (p) => normalizePhoneDigitsLast10(p.value) === alias.phoneDigits
    );
    if (hasPhone) return true;
  }
  return normalizeContactText(alias.targetDisplayName) === normalizeContactText(contact.displayName);
}
function getAliasesForContact(contact, allAliases) {
  const list = allAliases ?? getStoredContactAliases();
  return list.filter((alias) => doesAliasMatchContact(alias, contact));
}
function scoreContactMatch(contact, rawQuery, preloadedAlias) {
  const queryNorm = normalizeContactText(rawQuery);
  const digitsNeedle = String(rawQuery || "").replace(/[^\d]/g, "");
  if (!queryNorm && digitsNeedle.length < 3) {
    return { matchScore: 0, matchKind: "fuzzy" };
  }
  const alias = preloadedAlias !== void 0 ? preloadedAlias : findLearnedContactAlias(rawQuery);
  if (alias && doesAliasMatchContact(alias, contact)) {
    return {
      matchScore: 100,
      matchKind: "alias",
      matchedAlias: alias.spokenLabel
    };
  }
  if (digitsNeedle.length >= 3) {
    const phoneMatch = contact.phones.some((p) => {
      const d = p.value.replace(/[^\d]/g, "");
      return d.includes(digitsNeedle) || digitsNeedle.length >= 10 && d.endsWith(digitsNeedle.slice(-10));
    });
    if (phoneMatch) {
      return { matchScore: 95, matchKind: "phone" };
    }
  }
  const nameNorm = normalizeContactText(contact.displayName);
  if (queryNorm && nameNorm) {
    if (nameNorm === queryNorm) {
      return { matchScore: 98, matchKind: "exact" };
    }
    if (queryNorm.length >= 2 && nameNorm.startsWith(queryNorm)) {
      return { matchScore: 91, matchKind: "prefix" };
    }
  }
  const qTokens = tokenizeContactName(rawQuery);
  const cTokensRaw = tokenizeContactName(contact.displayName);
  const cTokensCore = stripNoiseTokens(cTokensRaw);
  let bestScore = 0;
  let bestKind = "fuzzy";
  if (qTokens.length === 1) {
    const qTok = qTokens[0];
    for (let i = 0; i < cTokensRaw.length; i++) {
      const res = scoreTokenPair(qTok, cTokensRaw[i]);
      const positionBonus = i === 0 ? 2 : 0;
      const candidateScore = res.score > 0 ? Math.min(97, res.score + positionBonus) : 0;
      if (candidateScore > bestScore) {
        bestScore = candidateScore;
        bestKind = res.kind;
      }
    }
    if (cTokensCore.length > 1) {
      const joinedCore = cTokensCore.join("");
      const joinedRes = scoreTokenPair(qTok, joinedCore);
      if (joinedRes.score > bestScore) {
        bestScore = joinedRes.score;
        bestKind = joinedRes.kind;
      }
    }
  } else if (qTokens.length > 1) {
    const qCore = stripNoiseTokens(qTokens);
    const activeQ = qCore.length > 0 ? qCore : qTokens;
    let sum = 0;
    let matchedCount = 0;
    let weakestKind = "exact";
    const kindRank = {
      alias: 5,
      exact: 4,
      phone: 4,
      prefix: 3,
      phonetic: 2,
      fuzzy: 1
    };
    for (const qt of activeQ) {
      let tokenBest = 0;
      let tokenKind = "fuzzy";
      for (const ct of cTokensRaw) {
        const res = scoreTokenPair(qt, ct);
        if (res.score > tokenBest) {
          tokenBest = res.score;
          tokenKind = res.kind;
        }
      }
      if (tokenBest >= 62) {
        matchedCount += 1;
        sum += tokenBest;
        if (kindRank[tokenKind] < kindRank[weakestKind]) {
          weakestKind = tokenKind;
        }
      }
    }
    if (matchedCount > 0) {
      const coverage = matchedCount / activeQ.length;
      const avg = sum / matchedCount;
      bestScore = Math.round(avg * (0.45 + 0.55 * coverage));
      bestKind = weakestKind;
    }
    const joinedQ = activeQ.join("");
    for (const ct of cTokensCore) {
      const res = scoreTokenPair(joinedQ, ct);
      if (res.score > bestScore) {
        bestScore = res.score;
        bestKind = res.kind;
      }
    }
  }
  if (bestScore < 60 && queryNorm.length >= 3) {
    const emailMatch = (contact.emails || []).some(
      (e) => e.value.toLowerCase().includes(queryNorm)
    );
    const orgMatch = Boolean(
      contact.organization && normalizeContactText(contact.organization).includes(queryNorm)
    );
    if (emailMatch || orgMatch) {
      bestScore = 62;
      bestKind = "fuzzy";
    }
  }
  return { matchScore: bestScore, matchKind: bestKind };
}
function rankContactsForQuery(contacts, rawQuery, minScore = 62) {
  const trimmed = rawQuery.trim();
  if (!trimmed) {
    return contacts.map((c) => ({ ...c, matchScore: 100, matchKind: "exact" }));
  }
  const learnedAlias = findLearnedContactAlias(trimmed);
  const scored = [];
  for (const contact of contacts) {
    const meta = scoreContactMatch(contact, trimmed, learnedAlias);
    if (meta.matchScore >= minScore) {
      scored.push({
        ...contact,
        matchScore: meta.matchScore,
        matchKind: meta.matchKind,
        ...meta.matchedAlias ? { matchedAlias: meta.matchedAlias } : {}
      });
    }
  }
  scored.sort((a, b) => {
    if (b.matchScore !== a.matchScore) return b.matchScore - a.matchScore;
    const aHasPhone = a.phones.length > 0 ? 1 : 0;
    const bHasPhone = b.phones.length > 0 ? 1 : 0;
    if (bHasPhone !== aHasPhone) return bHasPhone - aHasPhone;
    return a.displayName.localeCompare(b.displayName);
  });
  return scored;
}
function evaluateContactResolution(ranked, options) {
  const pool = (options == null ? void 0 : options.requirePhone) ? ranked.filter((c) => c.phones.length > 0) : ranked;
  if (pool.length === 0) {
    return { mode: "none", bestMatch: null, candidates: [] };
  }
  const top = pool[0];
  if (pool.length === 1) {
    if (top.matchScore >= 72) {
      return { mode: "auto_proceed", bestMatch: top, candidates: pool };
    }
    return { mode: "disambiguate", bestMatch: top, candidates: pool };
  }
  const second = pool[1];
  if (top.matchKind === "alias" && second.matchKind !== "alias") {
    return { mode: "auto_proceed", bestMatch: top, candidates: pool.slice(0, 5) };
  }
  if (top.matchKind === "exact" && second.matchKind !== "exact" && top.matchScore >= 95) {
    return { mode: "auto_proceed", bestMatch: top, candidates: pool.slice(0, 5) };
  }
  if (top.matchScore >= 78 && top.matchScore - second.matchScore >= 12) {
    return { mode: "auto_proceed", bestMatch: top, candidates: pool.slice(0, 5) };
  }
  const closeCandidates = pool.filter((c) => c.matchScore >= Math.max(66, top.matchScore - 14)).slice(0, 5);
  return {
    mode: "disambiguate",
    bestMatch: top,
    candidates: closeCandidates.length > 0 ? closeCandidates : pool.slice(0, 5)
  };
}
export {
  buildIndicPhoneticKeys,
  damerauLevenshtein,
  doesAliasMatchContact,
  evaluateContactResolution,
  findLearnedContactAlias,
  getAliasesForContact,
  getStoredContactAliases,
  learnContactAlias,
  normalizeContactText,
  normalizePhoneDigitsLast10,
  rankContactsForQuery,
  removeContactAlias,
  scoreContactMatch,
  tokenizeContactName
};
