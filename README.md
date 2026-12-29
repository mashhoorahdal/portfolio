# Portfolio

Personal portfolio of **Mashhoor Ahdal** — Platform Engineer, Full Stack & AI.

Live: https://mashhoorahdal.github.io/portfolio

## Features

- **Résumé chat** (`/ask`): ask about my work and get the matching lines from my résumé PDF. Runs entirely in the browser.
- **DAG playground** (`/lab/dag-playground`): build a task graph and run it with retries, backoff and failure propagation.
- **Mobile layout**: bottom tab bar on phones, with the résumé chat one tap away.
- **Contact form**: FormSubmit with client-side spam checks, and a mailto fallback when no key is set.
- Dark and light themes, reduced-motion support, smooth scrolling.

## How the résumé chat works

1. `pdf.js` reads `public/resume.pdf` in the browser.
2. The text is split into one entry per bullet, skills row or role. Total experience is calculated from the job dates.
3. `bge-small-en-v1.5` embeds each entry with transformers.js. The model is about 35 MB and is cached after the first question.
4. Questions are ranked by meaning (cosine similarity) plus shared keywords, with rare words counting for more.
5. Weak matches are dropped, so unrelated questions should get no result instead of a guess.

This is retrieval only: no language model writes the answers, and questions never leave the browser.

Accuracy is checked against 91 questions with known answers, some of which should match nothing:

```bash
node scripts/rag-eval.mjs            # tests public/resume.pdf
node scripts/rag-eval.mjs my.pdf --verbose
```

It currently gets 86 of 91 right, and exits with an error below 90%. Run it after changing the résumé or the search code.

## Tech Stack

- **Framework**: React 18, Vite 7, React Router 6
- **Styling**: Tailwind CSS 3, Lucide icons
- **Animation**: Framer Motion, Lenis
- **Résumé chat**: transformers.js, pdf.js
- **Hosting**: GitHub Pages, deployed by GitHub Actions

## Project Structure

```
src/
├── main.jsx             # Entry and routes
├── App.jsx              # Layout, smooth scroll
├── pageMeta.js          # Titles and preview text; the build writes one HTML file per page listed here
├── portfolio.js         # Site content: about, projects, skills, experience
├── components/          # Page sections, navigation, background
├── pages/               # Home, Ask, Lab, Experiment, NotFound
├── experiments/
│   ├── index.js         # Lab experiment registry
│   ├── DagPlayground.jsx
│   ├── dag/             # DAG engine, drawing, Lab preview
│   ├── RagChat.jsx      # Résumé chat, shown at /ask
│   └── rag/             # PDF parsing, search, transcript
├── contexts/            # Theme
└── utils/
scripts/rag-eval.mjs     # Résumé chat accuracy test
public/resume.pdf        # Résumé, also the source for the chat
```

## Getting Started

### Prerequisites
- Bun 1.x ([install](https://bun.sh))

### Install
```bash
git clone https://github.com/mashhoorahdal/portfolio.git
cd portfolio
bun install
```

### Environment
Copy `.env.example` to `.env.local` and set:

```
VITE_FORMSUBMIT_KEY=<your-formsubmit-hash>
```

Get the hash by submitting once to `https://formsubmit.co/<your-email>` and confirming via the activation email. Without this var, the contact form falls back to a mailto link. In CI, set `VITE_FORMSUBMIT_KEY` as a GitHub Actions secret — the deploy workflow injects it at build time.

### Develop
```bash
bun run dev
```
Opens at `http://localhost:5173/portfolio/`.

### Build
```bash
bun run build
```
Output → `dist/`.

### Preview production build
```bash
bun run preview
```

## Editing Content

Most site content lives in `src/portfolio.js`:

- `about`: name, résumé link, socials
- `projects`: name, description, stack, sourceCode, livePreview. A `livePreview` starting with `/` opens a page on this site.
- `skillCategories`: grouped skills
- `experiences`: work and education history

The home page intro is in `src/components/Hero/Hero.jsx`. To update the résumé, replace `public/resume.pdf` and run the accuracy test.

## Adding an Experiment

1. Create `src/experiments/MyExperiment.jsx` exporting a default React component.
2. Register it in `src/experiments/index.js` with a slug, title, blurb, tags, `Component`, and a small `Preview` for the Lab page.
3. It auto-appears on `/lab` and is reachable at `/lab/:slug`.
4. Add the path to `src/pageMeta.js` so GitHub Pages serves it as a real page, and to `public/sitemap.xml`.

## Deploy

Pushing to `main` builds the site and publishes it to GitHub Pages (`.github/workflows/deploy.yml`).

The build writes an `index.html` for each path in `src/pageMeta.js`. Any other path falls back to `public/404.html`. `/lab/rag-chat`, the old address of the chat, redirects to `/ask` and must stay listed: the link has been sent out.

## Releases

Versioning is automated via [release-please](https://github.com/googleapis/release-please). Use [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `feat!:` for breaking, etc.). On push to `main`, the workflow opens / updates a Release PR that bumps `package.json`, writes `CHANGELOG.md`, and — once merged — tags the commit (e.g. `v1.2.0`) and publishes a GitHub Release.

Commit type → bump:
- `fix:` → patch (`1.0.0` → `1.0.1`)
- `feat:` → minor (`1.0.0` → `1.1.0`)
- `feat!:` or `BREAKING CHANGE:` footer → major (`1.0.0` → `2.0.0`)

## License

Personal project — all rights reserved unless otherwise noted.

## Contact

- **LinkedIn**: https://linkedin.com/in/mashhoor-ahdal
- **GitHub**: https://github.com/mashhoorahdal
- **Email**: mashhoor.ahdal.work@gmail.com
