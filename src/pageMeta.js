// Pages other than home. The build writes a real HTML file for each, because
// GitHub Pages answers 404 for a path with no file behind it.
const ASK = {
  title: 'Ask my résumé — Mashhoor Ahdal',
  description: 'Ask about my work and get the matching lines from my résumé, right in your browser.',
};

export const HOME_TITLE = 'Mashhoor Ahdal — Platform Engineer, Full Stack & AI';

export const PAGES = {
  '/ask': ASK,
  '/lab': {
    title: 'Lab — Mashhoor Ahdal',
    description: 'Working models of systems I build, running in your browser.',
  },
  '/lab/dag-playground': {
    title: 'DAG Orchestrator — Mashhoor Ahdal',
    description: 'Build a task graph and run it, with retries, backoff and failure propagation.',
  },
  // Old address of /ask. Already in emails and a CV, so it has to keep working.
  '/lab/rag-chat': ASK,
};

// GitHub Pages adds a trailing slash to these paths.
export const titleFor = (pathname) => PAGES[pathname.replace(/\/$/, '')]?.title ?? HOME_TITLE;
