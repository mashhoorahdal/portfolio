import AsciiLogo from './AsciiLogo';
import { MEANING_ONLY_THRESHOLD, MODEL_ID, SCORE_THRESHOLD } from './pipeline';

export const COMMANDS = [
  { name: '/help', text: 'List commands and keys' },
  { name: '/how', text: 'Explain how the search works' },
  { name: '/clear', text: 'Clear the transcript' },
];

const STAGES = [
  { key: 'pdf', label: 'Read résumé.pdf' },
  { key: 'model', label: `Download ${MODEL_ID.split('/')[1]}` },
  { key: 'index', label: 'Embed each entry' },
];

const linkButton =
  'text-left text-accent underline-offset-4 hover:underline rounded-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-accent';

const DOT_COLORS = { done: 'text-emerald-500', active: 'text-accent', error: 'text-rose-500' };

// One terminal step: a status dot, a title, and output hanging off a corner.
const Step = ({ status = 'done', title, children }) => (
  <div className="grid grid-cols-[1.25rem_minmax(0,1fr)]">
    <span
      aria-hidden="true"
      className={`${DOT_COLORS[status]} ${status === 'active' ? 'motion-safe:animate-pulse' : ''}`}
    >
      ●
    </span>
    <span className="font-medium text-fg">{title}</span>
    <span aria-hidden="true" className="text-fg-subtle">
      └
    </span>
    <div className="min-w-0 text-fg-muted">{children}</div>
  </div>
);

export const Welcome = ({ suggestions, onAsk }) => (
  <div className="rounded-lg border border-accent/40 p-4 sm:p-5 grid gap-4 sm:gap-8 sm:grid-cols-[auto_minmax(0,1fr)]">
    <div className="space-y-3">
      <AsciiLogo />
      <p className="hidden sm:block text-fg-muted">résumé search</p>
    </div>
    <div className="space-y-4 min-w-0">
      <p className="text-fg-muted">
        Ask about my work and get the matching lines from my résumé. Everything runs in your
        browser. The first question downloads a ~35 MB search model, which is then cached.
      </p>
      <div>
        <p className="text-fg">Try asking</p>
        <ul className="mt-1 sm:space-y-1">
          {suggestions.map((question) => (
            <li key={question}>
              <button type="button" onClick={() => onAsk(question)} className={`w-full sm:w-auto min-h-11 sm:min-h-0 ${linkButton}`}>
                {question}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  </div>
);

const Results = ({ results, total, ms }) => (
  <Step title={'Search résumé.pdf'}>
    <p>
      {results.length} {results.length === 1 ? 'result' : 'results'} from {total} entries in {ms} ms
    </p>
    {results.length === 0 ? (
      <p className="mt-2 text-fg">
        Nothing in the résumé matched that closely. Try asking about backend work, Kafka, billing,
        AI features, or open source.
      </p>
    ) : (
      <ol className="mt-3 space-y-3">
        {results.map(({ chunk, score }) => (
          <li key={chunk.id} className="border-l-2 border-accent/40 pl-3">
            <p className="text-fg break-words">{chunk.text}</p>
            <p className="mt-1 flex flex-wrap gap-x-4 text-xs">
              <span className="text-accent">{chunk.section}</span>
              {chunk.context && <span>{chunk.context}</span>}
              <span>score {score.toFixed(2)}</span>
            </p>
          </li>
        ))}
      </ol>
    )}
  </Step>
);

const Help = () => (
  <Step title="Help">
    <dl className="grid grid-cols-[5rem_minmax(0,1fr)] gap-y-1">
      {[...COMMANDS, { name: '↑ ↓', text: 'Step through earlier questions' }].map(({ name, text }) => (
        <div key={name} className="contents">
          <dt className="text-accent">{name}</dt>
          <dd>{text}</dd>
        </div>
      ))}
    </dl>
  </Step>
);

const How = () => (
  <Step title="How this works">
    <div className="space-y-3 max-w-[70ch]">
      <p>
        This is the retrieval half of RAG, with no server. On your first question the page fetches
        my résumé PDF, extracts the text with pdf.js, and splits it into one entry per fact: a
        bullet, a skills row, or a role. Each entry becomes a 384-dimensional vector using{' '}
        <span className="text-fg break-words">{MODEL_ID}</span>, running locally with
        transformers.js.
      </p>
      <p>
        Your question is embedded with the same model. Entries are scored on meaning (cosine
        similarity) plus exact terms like &quot;Kafka&quot;, weighted by how rare they are. Up to 3
        results scoring at least {SCORE_THRESHOLD} come back, or {MEANING_ONLY_THRESHOLD} when they
        share no word with your question. Below that, it says it found nothing instead of guessing.
      </p>
      <p>
        Honest scope: this is retrieval only. No language model rewrites the answers, so what you
        see is text from the PDF. The one exception is total experience, which is calculated from
        the job dates and labelled that way. Your questions never leave the browser.
      </p>
    </div>
  </Step>
);

export const Entry = ({ entry }) => {
  switch (entry.type) {
    case 'user':
      return (
        <p className="grid grid-cols-[1.25rem_minmax(0,1fr)] rounded bg-accent/10 py-1">
          <span aria-hidden="true" className="text-accent pl-1">
            &gt;
          </span>
          <span className="text-fg break-words">{entry.text}</span>
        </p>
      );
    case 'results':
      return <Results {...entry} />;
    case 'indexed':
      return (
        <Step title={'Index résumé.pdf'}>
          <p>{entry.total} entries ready to search</p>
        </Step>
      );
    case 'help':
      return <Help />;
    case 'how':
      return <How />;
    default:
      return (
        <Step status="error" title={`Unknown command: ${entry.text}`}>
          <p>Type /help to see what you can run, or ask a question without the slash.</p>
        </Step>
      );
  }
};

const BAR_CELLS = 20;

export const Loading = ({ stage, progress }) => {
  const current = STAGES.findIndex((s) => s.key === stage);
  const percent = Math.round(progress * 100);
  const filled = Math.round(progress * BAR_CELLS);
  return (
    <Step status="active" title={'Index résumé.pdf'}>
      <ul className="space-y-1">
        {STAGES.map(({ key, label }, i) => (
          <li key={key} className={i === current ? 'text-fg' : i > current ? 'opacity-60' : ''}>
            <span className="inline-block w-14">
              {i < current ? 'done' : i === current ? 'now' : 'next'}
            </span>
            {label}
            {key === 'model' && i === current && (
              <span aria-hidden="true" className="block pl-14 whitespace-pre text-accent">
                [{'#'.repeat(filled)}
                {'.'.repeat(BAR_CELLS - filled)}] {percent}%
              </span>
            )}
          </li>
        ))}
      </ul>
    </Step>
  );
};

export const Failure = ({ message, onRetry }) => (
  <Step status="error" title="Search failed">
    <p className="break-words">{message}</p>
    <button type="button" onClick={onRetry} className={`mt-2 min-h-11 sm:min-h-0 ${linkButton}`}>
      Retry
    </button>
  </Step>
);
