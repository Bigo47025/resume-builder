// Writing helpers for bullets and the summary. Pure functions, so they are unit-tested in tests/.
export const LIMITS = { bulletLong: 180, bulletShort: 25, summaryLong: 600 };

export function allVerbs(verbs) { return Object.values(verbs.groups).flat(); }

export function weakStart(text, verbs) {
  const t = text.trim().toLowerCase();
  return verbs.weak.find(w => t === w || t.startsWith(w + ' ')) || null;
}

// Returns a list of { kind, msg, chips? } hints for one bullet.
export function bulletHints(text, verbs) {
  const t = (text || '').trim(), out = [];
  if (!t) return [{ kind: 'tip', msg: 'Start with an action verb:', chips: suggestVerbs('', verbs) }];
  const weak = weakStart(t, verbs);
  if (weak) out.push({ kind: 'warn', msg: `Swap “${weak}” for a strong verb:`, chips: suggestVerbs(t, verbs), replace: weak });
  else {
    const first = t.split(/\s+/)[0].replace(/[^a-z]/gi, '');
    const known = allVerbs(verbs).some(v => v.toLowerCase() === first.toLowerCase()) || /ed$/i.test(first);
    if (!known) out.push({ kind: 'tip', msg: 'Bullets read best starting with a past-tense verb, e.g. “Led…”, “Built…”.' });
  }
  if (!/\d/.test(t)) out.push({ kind: 'tip', msg: 'Quantify your impact: add a number (how many, how much, how fast, what %).' });
  if (t.length > LIMITS.bulletLong) out.push({ kind: 'warn', msg: `Long bullet (${t.length} characters). Aim for one or two lines, under ${LIMITS.bulletLong}.` });
  else if (t.length < LIMITS.bulletShort) out.push({ kind: 'tip', msg: 'A bit short: add the result or why it mattered.' });
  return out;
}

export function suggestVerbs(text, verbs, n = 6) {
  const t = text.toLowerCase();
  let groups = ['Led', 'Built', 'Improved', 'Delivered'];
  if (/report|data|analy|research|metric|test/.test(t)) groups = ['Analyzed', 'Improved', 'Built'];
  else if (/team|staff|train|mentor|manage|supervis/.test(t)) groups = ['Led', 'Communicated', 'Improved'];
  else if (/customer|client|present|write|email|vendor/.test(t)) groups = ['Communicated', 'Delivered', 'Improved'];
  const pool = groups.flatMap(g => verbs.groups[g].slice(0, 4));
  return [...new Set(pool)].slice(0, n);
}

export function applyVerb(text, verb, weak) {
  const t = text.trim();
  if (!t) return verb + ' ';
  if (weak) { const rest = t.slice(weak.length).trim(); return verb + (rest ? ' ' + rest : ' '); }
  return verb + ' ' + t.charAt(0).toLowerCase() + t.slice(1);
}

export function summaryHints(text) {
  const t = (text || '').trim();
  if (!t) return [{ kind: 'tip', msg: 'Two or three sentences: who you are, what you are great at, and what you want next.' }];
  const out = [];
  if (t.length > LIMITS.summaryLong) out.push({ kind: 'warn', msg: `Long summary (${t.length} characters). Recruiters skim: aim for under ${LIMITS.summaryLong}.` });
  if (/\b(I|me|my)\b/.test(t)) out.push({ kind: 'tip', msg: 'Resumes usually skip “I” and “my”: “Analyst with 5 years…” instead of “I am an analyst…”.' });
  return out;
}
