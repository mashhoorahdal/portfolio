import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { projects } from '../../portfolio';
import ProjectCard from '../ProjectContainer/ProjectContainer';

const Projects = () => {
  const allStacks = useMemo(() => {
    const set = new Set();
    projects.forEach((p) => p.stack?.forEach((s) => set.add(s)));
    return ['All', ...Array.from(set)];
  }, []);

  const [filter, setFilter] = useState('All');

  const filtered = filter === 'All'
    ? projects
    : projects.filter((p) => p.stack?.includes(filter));

  if (!projects.length) return null;

  return (
    <section id="projects" className="section">
      <div className="container-x">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: 0.6 }}
          className="mb-10"
        >
          <h2 className="section-title">Projects I&apos;ve shipped</h2>
          <p className="text-fg-muted max-w-xl">
            Full-stack apps, AI tools, and side experiments — a snapshot of things I&apos;ve built.
          </p>
        </motion.div>

        <div className="mb-6 -mx-6 px-6 flex gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mb-8 sm:mx-0 sm:px-0 sm:flex-wrap sm:overflow-visible">
          {allStacks.map((tag) => (
            <button
              key={tag}
              onClick={() => setFilter(tag)}
              className={`shrink-0 min-h-11 sm:min-h-0 px-4 sm:px-3 py-1.5 rounded-full text-xs font-mono border transition-all ${
                filter === tag
                  ? 'bg-accent text-bg border-accent'
                  : 'border-border text-fg-muted hover:border-accent/50 hover:text-fg'
              }`}
            >
              {tag}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-6 auto-rows-[minmax(220px,auto)] gap-4 md:gap-5">
          {filtered.map((project, i) => (
            <ProjectCard
              key={project.name}
              project={project}
              index={i}
              featured={i === 0}
            />
          ))}
        </div>

        <Link
          to="/lab"
          className="group mt-6 inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-accent hover:underline underline-offset-4"
        >
          Try the DAG playground in the Lab
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>
    </section>
  );
};

export default Projects;
