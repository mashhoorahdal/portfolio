import { useEffect, useRef, useState } from 'react';
import {
  MODEL_ID,
  SCORE_THRESHOLD,
  extractPdfLines,
  chunkLines,
  embeddableText,
  loadEmbedder,
  embed,
  embedQuery,
  search,
} from './rag/pipeline';
import { COMMANDS, Entry, Failure, Loading, Welcome } from './rag/Transcript';

const SUGGESTIONS = [
  'What has he done with Kafka?',
  'Tell me about his billing work',
  'Has he built LLM agents?',
  'Open source contributions?',
];

const RagChat = () => {
  const [entries, setEntries] = useState([]);
  const [input, setInput] = useState('');
  const [phase, setPhase] = useState('idle'); // idle | loading | searching | ready | error
  const [stage, setStage] = useState('pdf');
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');

  const indexRef = useRef(null); // { embedder, chunks, vectors }
  const pendingRef = useRef(null); // question being answered, or the one that failed
  const workingRef = useRef(false); // state updates too late to stop a double Enter
  const nextIdRef = useRef(0);
  const historyRef = useRef({ items: [], at: 0, draft: '' });
  const transcriptRef = useRef(null);
  const inputRef = useRef(null);

  // Bring the latest question to the top of the transcript. Scrolls that box
  // only: scrollIntoView would drag the whole page along.
  useEffect(() => {
    const box = transcriptRef.current;
    const questions = box?.querySelectorAll('[data-entry="user"]');
    if (!questions?.length) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    box.scrollTo({
      top: questions[questions.length - 1].offsetTop - 16,
      behavior: calm ? 'auto' : 'smooth',
    });
  }, [entries, phase]);

  const add = (...items) =>
    setEntries((list) => [...list, ...items.map((item) => ({ ...item, id: nextIdRef.current++ }))]);

  const buildIndex = async () => {
    setPhase('loading');
    setStage('pdf');
    setProgress(0);
    const chunks = chunkLines(await extractPdfLines());

    setStage('model');
    // Small config files report progress too; only the weights are worth showing.
    const embedder = await loadEmbedder((fraction, file) => {
      if (file?.endsWith('.onnx')) setProgress(fraction);
    });

    setStage('index');
    const vectors = await embed(embedder, chunks.map(embeddableText));
    indexRef.current = { embedder, chunks, vectors };
    add({ type: 'indexed', total: chunks.length });
  };

  const answer = async (question) => {
    if (workingRef.current) return;
    workingRef.current = true;
    pendingRef.current = question;
    setError('');
    try {
      if (!indexRef.current) await buildIndex();
      setPhase('searching');
      const { embedder, chunks, vectors } = indexRef.current;
      const start = performance.now();
      const queryVector = await embedQuery(embedder, question);
      const results = search(question, queryVector, vectors, chunks).filter(
        (r) => r.score >= SCORE_THRESHOLD
      );
      const ms = Math.round(performance.now() - start);
      add({ type: 'results', results, ms, total: chunks.length });
      pendingRef.current = null;
      setPhase('ready');
    } catch (err) {
      setError(err?.message || 'The search index could not be built.');
      setPhase('error');
    } finally {
      workingRef.current = false;
    }
  };

  const clear = () => {
    if (!workingRef.current) {
      pendingRef.current = null;
      setPhase(indexRef.current ? 'ready' : 'idle');
    }
    // Keep a question that is still being answered, or its answer lands alone.
    const pending = pendingRef.current;
    setEntries((list) => {
      const last = list.findLast((e) => e.type === 'user' && e.text === pending);
      return pending && last ? [last] : [];
    });
  };

  const submit = (raw) => {
    const text = raw.trim();
    if (!text) return;
    const isCommand = text.startsWith('/');
    if (!isCommand && workingRef.current) return;

    const history = historyRef.current;
    if (history.items.at(-1) !== text) history.items.push(text);
    history.at = history.items.length;
    history.draft = '';
    setInput('');
    inputRef.current?.focus({ preventScroll: true });

    if (!isCommand) {
      add({ type: 'user', text });
      answer(text);
      return;
    }
    const command = text.toLowerCase();
    if (command === '/clear') {
      clear();
      return;
    }
    const known = COMMANDS.some((c) => c.name === command);
    add({ type: 'user', text }, known ? { type: command.slice(1) } : { type: 'unknown', text });
  };

  const onKeyDown = (e) => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    const history = historyRef.current;
    const at = history.at + (e.key === 'ArrowUp' ? -1 : 1);
    if (at < 0 || at > history.items.length) return;
    e.preventDefault();
    if (history.at === history.items.length) history.draft = input;
    history.at = at;
    setInput(history.items[at] ?? history.draft);
  };

  // Clicking anywhere in a terminal means "type here". Skipped on touch, where
  // it would pop up the keyboard, and while selecting text.
  const focusPrompt = () => {
    if (!window.matchMedia('(pointer: fine)').matches || window.getSelection()?.toString()) return;
    inputRef.current?.focus({ preventScroll: true });
  };

  const working = phase === 'loading' || phase === 'searching';
  const matchingCommands = input.startsWith('/')
    ? COMMANDS.filter((c) => c.name.startsWith(input.trim().toLowerCase()))
    : [];

  return (
    <div className="rounded-xl border border-border-strong bg-bg font-mono text-[13px] leading-relaxed shadow-glow">
      <div
        ref={transcriptRef}
        data-lenis-prevent
        role="log"
        aria-live="polite"
        aria-label="Résumé search transcript"
        tabIndex={0}
        onClick={focusPrompt}
        className="relative h-[min(34rem,70vh)] overflow-y-auto rounded-t-xl p-3 sm:p-5 space-y-5 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
      >
        <Welcome suggestions={SUGGESTIONS} onAsk={submit} />
        {entries.map((entry) => (
          <div key={entry.id} data-entry={entry.type}>
            <Entry entry={entry} />
          </div>
        ))}
        {phase === 'loading' && <Loading stage={stage} progress={progress} />}
        {phase === 'error' && (
          <Failure message={error} onRetry={() => answer(pendingRef.current)} />
        )}
      </div>

      <div className="relative p-3 sm:px-5 sm:pb-4">
        {matchingCommands.length > 0 && (
          <ul className="absolute bottom-full inset-x-3 sm:inset-x-5 rounded-lg border border-border-strong bg-bg-alt px-3 py-2 text-fg-muted">
            {matchingCommands.map(({ name, text }) => (
              <li key={name}>
                <button
                  type="button"
                  onClick={() => submit(name)}
                  className="grid w-full grid-cols-[5rem_minmax(0,1fr)] text-left hover:text-fg rounded-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <span className="text-accent">{name}</span>
                  <span>{text}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <form
          onClick={() => inputRef.current?.focus({ preventScroll: true })}
          onSubmit={(e) => {
            e.preventDefault();
            submit(input);
          }}
          className="flex items-center gap-2 rounded-lg border border-border-strong px-3 transition-colors focus-within:border-accent focus-within:ring-1 focus-within:ring-accent"
        >
          <span aria-hidden="true" className="text-accent">
            &gt;
          </span>
          <label htmlFor="resume-question" className="sr-only">
            Ask about my experience, or type a slash command
          </label>
          <input
            id="resume-question"
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Ask about my experience"
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="send"
            className="min-w-0 flex-1 bg-transparent py-2.5 text-base sm:text-[13px] text-fg caret-accent placeholder:text-fg-muted outline-none"
          />
        </form>
        <p className="mt-2 flex flex-wrap justify-between gap-x-4 px-3 text-xs text-fg-muted">
          <span>/help for commands</span>
          <span>
            {working
              ? 'Working on your question'
              : indexRef.current
                ? `${MODEL_ID.split('/')[1]}, ${indexRef.current.chunks.length} entries`
                : 'Runs in your browser'}
          </span>
        </p>
      </div>
    </div>
  );
};

export default RagChat;
