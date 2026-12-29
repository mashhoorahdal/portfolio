import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { experiments } from '../experiments';

const Lab = () => (
  <section className="relative pt-24 pb-4 sm:pt-32 sm:pb-12">
    <div className="container-x">
      <h1 className="font-display font-extrabold tracking-tight text-4xl sm:text-5xl">Lab</h1>
      <p className="mt-3 text-fg-muted text-base sm:text-lg">
        Working models of systems I build, running in your browser.
      </p>

      <div className="mt-8 sm:mt-10 space-y-5">
        {experiments.map(({ slug, title, blurb, Preview }) => (
          <Link
            key={slug}
            to={`/lab/${slug}`}
            className="group grid lg:grid-cols-[3fr_2fr] overflow-hidden rounded-2xl border border-border bg-bg-card hover:border-accent/50 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <div className="flex items-center bg-[#08080f] p-4 sm:p-8">
              <Preview />
            </div>
            <div className="flex flex-col justify-center p-5 sm:p-8">
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">{title}</h2>
              <p className="mt-3 text-fg-muted leading-relaxed">{blurb}</p>
              <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-accent">
                Open the playground
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </span>
            </div>
          </Link>
        ))}
      </div>

      <Link
        to="/ask#how"
        className="mt-4 inline-flex min-h-11 items-center text-sm text-fg-muted underline underline-offset-4 decoration-border-strong hover:text-accent transition-colors"
      >
        How I built the résumé chat
      </Link>
    </div>
  </section>
);

export default Lab;
