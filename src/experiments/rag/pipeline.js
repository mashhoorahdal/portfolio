// RAG retrieval pipeline: PDF → text → chunks → embeddings → hybrid search.
// Heavy deps (pdfjs-dist, transformers.js) are dynamically imported so they
// never touch the main bundle — they load on the visitor's first question.

// Trained for question → passage search; plain sentence-similarity models
// (MiniLM) score "Where did he study?" closer to random bullets.
export const MODEL_ID = 'Xenova/bge-small-en-v1.5';
const QUERY_PREFIX = 'Represent this sentence for searching relevant passages: ';

const SECTION_NAMES =
  /^(summary|profile|about|(work |professional )?experience|employment|projects|open source|education|(technical )?skills|certifications|awards|publications|languages)$/i;
const ALL_CAPS_HEADER = /^[A-Z][A-Z &/]{2,40}$/;
const BULLET = /^[•▪‣◦]\s*/;
const LABELLED_ROW = /^[A-Z][\w &/-]{1,30}: /; // "Frontend: React, …"
const YEAR = /\b(19|20)\d{2}\b/;

const isSectionHeader = (text) => SECTION_NAMES.test(text) || ALL_CAPS_HEADER.test(text);

// pdf.js text items → visual lines. Keeps each line's x position, because
// indentation is what tells a wrapped bullet apart from a new entry.
export function itemsToLines(items) {
  const lines = [];
  let line = null;
  for (const item of items) {
    if (!item.str) continue;
    const [x, y] = [item.transform[4], item.transform[5]];
    if (!line || Math.abs(y - line.y) > 2) {
      line = { text: '', x, y, end: x };
      lines.push(line);
    }
    const gap = x - line.end > 1 && !line.text.endsWith(' ') && !item.str.startsWith(' ');
    line.text += (gap ? ' ' : '') + item.str;
    line.end = x + item.width;
  }
  return lines
    .map(({ text, x }) => ({ text: text.replace(/\s+/g, ' ').trim(), x }))
    .filter((l) => l.text);
}

export async function extractPdfLines() {
  const pdfjs = await import('pdfjs-dist');
  const workerUrl = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

  const url = new URL(`${import.meta.env.BASE_URL}resume.pdf`, window.location.origin).href;
  const doc = await pdfjs.getDocument({ url }).promise;
  const lines = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    lines.push(...itemsToLines((await page.getTextContent()).items));
  }
  return lines;
}

// Rejoin a wrapped line, undoing LaTeX hyphenation ("deter-" + "ministic").
const joinWrapped = (text, next) =>
  /[a-z]-$/.test(text) && /^[a-z]/.test(next) ? text.slice(0, -1) + next : `${text} ${next}`;

const MONTHS = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
const DATE_RANGE = /([A-Z][a-z]{2})[a-z]* (\d{4}) ?[-–—] ?(?:([A-Z][a-z]{2})[a-z]* (\d{4})|Present)/g;
const plural = (n, unit) => (n ? `${n} ${unit}${n === 1 ? '' : 's'}` : '');

// A résumé lists dates, never the total, so "how much experience" has no line
// to find. Counts each month once, because overlapping roles share months.
export function totalExperience(text, now = new Date()) {
  const monthIndex = (name, year) => Number(year) * 12 + MONTHS.indexOf(name.toLowerCase());
  const worked = new Set();
  for (const [, m1, y1, m2, y2] of text.matchAll(DATE_RANGE)) {
    const end = m2 ? monthIndex(m2, y2) : now.getFullYear() * 12 + now.getMonth();
    for (let m = monthIndex(m1, y1); m < end; m++) worked.add(m);
  }
  return [plural(Math.floor(worked.size / 12), 'year'), plural(worked.size % 12, 'month')]
    .filter(Boolean)
    .join(' ');
}

// One chunk per fact: a bullet, a skills row, or an entry heading (role,
// project, degree). Bullets remember the entry they sit under, so "Built
// Stripe billing" still knows which job it belongs to.
export function chunkLines(lines, now = new Date()) {
  const chunks = [];
  let section = 'Contact';
  let entry = '';
  let heading = [];
  let bullet = null; // { text, x } while a bullet may still wrap

  const push = (text, context = '') =>
    chunks.push({ id: chunks.length, section, context, text });
  const flushBullet = () => {
    if (bullet) push(bullet.text, entry);
    bullet = null;
  };
  const flushHeading = () => {
    if (!heading.length) return;
    entry = heading.findLast((l) => YEAR.test(l)) ?? heading[0];
    push(heading.join(' '));
    heading = [];
  };

  for (const { text, x } of lines) {
    if (isSectionHeader(text)) {
      flushBullet();
      flushHeading();
      section = text;
      entry = '';
    } else if (BULLET.test(text)) {
      flushBullet();
      flushHeading();
      bullet = { text: text.replace(BULLET, ''), x };
    } else if (bullet && x > bullet.x + 2) {
      bullet.text = joinWrapped(bullet.text, text);
    } else {
      flushBullet();
      if (LABELLED_ROW.test(text)) flushHeading();
      heading.push(text);
    }
  }
  flushBullet();
  flushHeading();

  const roles = chunks.filter((c) => c.section === 'Experience' && !c.context);
  const total = totalExperience(roles.map((c) => c.text).join('\n'), now);
  if (total) {
    section = 'Experience';
    push(`${total} of professional experience`, CALCULATED);
  }
  return chunks;
}

// Résumés rarely contain the words people ask with ("study", "employer").
const SECTION_HINTS = {
  contact: 'contact details, location, based in, email address, phone number, GitHub, LinkedIn',
  education: 'education, study, degree, college, university, graduated',
  skills: 'skills, tools and technologies',
  'open source': 'open source contributions',
};

// Skills rows are labelled in résumé terms; visitors ask in plainer ones.
const ROW_HINTS = {
  observability: 'monitoring, logging, error tracking',
  'platform & infra': 'cloud services, DevOps, infrastructure',
  'backend & data': 'databases, message queues, APIs',
  frontend: 'user interface, mobile apps',
};

const CALCULATED = 'Calculated from the job dates in this résumé';

const describe = ({ section, context, text }) => {
  if (context === CALCULATED) {
    return 'total years of experience, how much experience, how long he has worked';
  }
  if (section === 'Experience' && !context) {
    return /\bpresent\b/i.test(text) ? 'current job, working now, employer, company' : 'previous job';
  }
  const rowHint = ROW_HINTS[text.match(LABELLED_ROW)?.[0].slice(0, -2).toLowerCase()];
  return [SECTION_HINTS[section.toLowerCase()] ?? section, rowHint, context].filter(Boolean).join(': ');
};

// Embed chunks with their section and entry as context.
export const embeddableText = (chunk) => `${describe(chunk)}: ${chunk.text}`;

let embedderPromise = null;

export function loadEmbedder(onProgress) {
  if (!embedderPromise) {
    embedderPromise = (async () => {
      const { pipeline, env } = await import('@huggingface/transformers');
      env.allowLocalModels = false;
      return pipeline('feature-extraction', MODEL_ID, {
        dtype: 'q8',
        progress_callback: (p) => {
          if (p.status === 'progress' && p.total) {
            onProgress?.(p.loaded / p.total, p.file);
          }
        },
      });
    })();
    embedderPromise.catch(() => {
      embedderPromise = null; // allow retry after a failed download
    });
  }
  return embedderPromise;
}

export async function embed(embedder, texts) {
  const output = await embedder(texts, { pooling: 'cls', normalize: true });
  const [n, dim] = [texts.length, output.dims.at(-1)];
  const vectors = [];
  for (let i = 0; i < n; i++) {
    vectors.push(output.data.slice(i * dim, (i + 1) * dim));
  }
  return vectors;
}

// Vectors are L2-normalized, so cosine similarity is a plain dot product.
const dot = (a, b) => {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
};

const STOPWORDS = new Set(
  `a an the is are was were be been he his him she her it its do does did done has have had can
   could what when where which who how why many much of in on at to for with and or any about tell
   me you your i s know use used work worked built build experience write give show please`.split(/\s+/)
);

// Light stemming so "payments"/"payment" and "studied"/"study" meet.
const stem = (t) =>
  t.length < 4 ? t : t.replace(/(ied|ies|y)$/, 'i').replace(/(ing|ed|es|s|e)$/, '');

const tokens = (text) =>
  (text.toLowerCase().match(/[a-z0-9][a-z0-9+#]*/g) ?? [])
    .filter((t) => !STOPWORDS.has(t))
    .map((t) => (t === 'led' ? 'lead' : stem(t)));

const KEYWORD_WEIGHT = 0.25;
const MAX_DROP_FROM_BEST = 0.12;

// Cosine carries meaning; keyword coverage rescues exact terms ("Kafka").
// Rare words count for more, so "Kafka" outweighs "tools".
export function search(query, queryVector, chunkVectors, chunks, topK = 3) {
  const chunkTokens = chunks.map((c) => new Set(tokens(embeddableText(c))));
  const weights = new Map(
    tokens(query).map((t) => {
      const seenIn = chunkTokens.filter((set) => set.has(t)).length;
      return [t, Math.log(1 + chunks.length / (1 + seenIn))];
    })
  );
  const total = [...weights.values()].reduce((sum, w) => sum + w, 0);

  const ranked = chunkVectors
    .map((v, i) => {
      const cosine = dot(queryVector, v);
      let hits = 0;
      for (const [t, w] of weights) if (chunkTokens[i].has(t)) hits += w;
      const coverage = total ? hits / total : 0;
      return { chunk: chunks[i], score: cosine + KEYWORD_WEIGHT * coverage, cosine, coverage };
    })
    .sort((a, b) => b.score - a.score);
  return ranked
    .filter((r) => r.score >= ranked[0].score - MAX_DROP_FROM_BEST)
    .slice(0, topK);
}

export const embedQuery = async (embedder, question) =>
  (await embed(embedder, [QUERY_PREFIX + question]))[0];

// Unrelated questions fall below these, so they get "no match", not a guess.
// With no word in common, only a strong match in meaning is trusted.
export const SCORE_THRESHOLD = 0.52;
export const MEANING_ONLY_THRESHOLD = 0.62;
export const isMatch = ({ score, coverage }) =>
  score >= (coverage > 0 ? SCORE_THRESHOLD : MEANING_ONLY_THRESHOLD);
