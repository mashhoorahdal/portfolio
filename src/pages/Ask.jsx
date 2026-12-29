import { Link, useLocation } from 'react-router-dom';
import { Download, Mail } from 'lucide-react';
import RagChat from '../experiments/RagChat';
import { about } from '../portfolio';

const action =
  'inline-flex min-h-11 items-center gap-1.5 text-sm text-fg-muted hover:text-accent transition-colors rounded-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-accent';

// Fills the screen between the header and the tab bar: see .app-screen.
const Ask = () => {
  const showHow = useLocation().hash === '#how';
  return (
    <section className="container-x flex h-full flex-col pb-2 pt-[calc(4rem+env(safe-area-inset-top))] md:pb-6">
      <div className="mx-auto flex w-full max-w-4xl min-h-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-3 pb-1 md:pb-3 short:hidden">
          <h1 className="whitespace-nowrap font-display text-lg sm:text-2xl md:text-3xl font-bold tracking-tight">
            Ask my résumé
          </h1>
          <div className="flex items-center gap-4 sm:gap-6">
            <a
              href={about.resume}
              download
              target="_blank"
              rel="noreferrer"
              aria-label="Download résumé"
              className={action}
            >
              <Download className="h-4 w-4" />
              <span className="sm:hidden">Résumé</span>
              <span className="hidden sm:inline">Download résumé</span>
            </a>
            <Link to="/#contact" aria-label="Contact me" className={action}>
              <Mail className="h-4 w-4" />
              <span className="sm:hidden">Contact</span>
              <span className="hidden sm:inline">Contact me</span>
            </Link>
          </div>
        </header>
        <div className="-mx-3 min-h-0 flex-1 sm:mx-0">
          <RagChat showHow={showHow} />
        </div>
      </div>
    </section>
  );
};

export default Ask;
