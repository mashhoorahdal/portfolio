import DagPlayground from './DagPlayground';
import DagPreview from './dag/DagPreview';

export const experiments = [
  {
    slug: 'dag-playground',
    title: 'DAG Orchestrator',
    blurb:
      'Build a task graph, then run it: event-driven scheduling, retries with exponential backoff, failure propagation — with a live event log.',
    tags: ['distributed-systems', 'scheduling', 'event-driven', 'svg'],
    Component: DagPlayground,
    Preview: DagPreview,
  },
];

export const findExperiment = (slug) =>
  experiments.find((e) => e.slug === slug) || null;
