import { useEffect, useRef, useState } from 'react';
import { useInView, useReducedMotion } from 'framer-motion';
import { STATUS, advance, createRun } from './engine';
import { DagEdges, DagNode } from './Graph';

const NODES = [
  { id: 'extract_api', label: 'extract_api', x: 0, y: 0 },
  { id: 'extract_db', label: 'extract_db', x: 0, y: 92 },
  { id: 'transform', label: 'transform', x: 180, y: 46 },
  { id: 'load', label: 'load', x: 360, y: 46 },
];
const EDGES = [
  { from: 'extract_api', to: 'transform' },
  { from: 'extract_db', to: 'transform' },
  { from: 'transform', to: 'load' },
];
const TICK_MS = 700;
const REST_TICKS = 4; // hold a finished run before the next one starts
const FAILURE_RATE = 0.2;

const DONE = {
  ...createRun(NODES),
  statuses: Object.fromEntries(NODES.map((n) => [n.id, STATUS.SUCCESS])),
};

// A real run on a loop. Stops off screen; shows a finished run instead when
// the visitor prefers reduced motion.
const DagPreview = () => {
  const [run, setRun] = useState(() => createRun(NODES));
  const ref = useRef(null);
  const inView = useInView(ref);
  const calm = useReducedMotion();

  useEffect(() => {
    if (!inView || calm) return;
    let current = createRun(NODES);
    let rested = 0;
    const id = setInterval(() => {
      if (!current.finished) {
        current = advance(current, NODES, EDGES, FAILURE_RATE).state;
        rested = 0;
      } else if (++rested >= REST_TICKS) {
        current = createRun(NODES);
      }
      setRun(current);
    }, TICK_MS);
    return () => clearInterval(id);
  }, [inView, calm]);

  const shown = calm ? DONE : run;
  return (
    <svg ref={ref} viewBox="-16 -16 524 168" aria-hidden="true" className="block w-full">
      <DagEdges nodes={NODES} edges={EDGES} run={shown} />
      {NODES.map((n) => (
        <DagNode key={n.id} node={n} run={shown} />
      ))}
    </svg>
  );
};

export default DagPreview;
