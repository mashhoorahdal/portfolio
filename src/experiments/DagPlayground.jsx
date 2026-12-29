import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Play, Square, RotateCcw, Plus, Trash2, Link2 } from 'lucide-react';
import {
  MAX_RETRIES,
  PRESETS,
  createRun,
  createsCycle,
  advance,
} from './dag/engine';
import { DagEdges, DagNode, NODE_H, NODE_W } from './dag/Graph';

const CANVAS_W = 880;
const CANVAS_H = 360;

const EVENT_COLOR = {
  node_queued: 'text-sky-400',
  node_started: 'text-amber-400',
  node_succeeded: 'text-emerald-400',
  node_failed: 'text-rose-400',
  retry_scheduled: 'text-orange-400',
  node_dead: 'text-rose-500',
  node_skipped: 'text-fg-subtle',
  run_finished: 'text-accent',
};

const DagPlayground = () => {
  const [nodes, setNodes] = useState(PRESETS.etl.nodes);
  const [edges, setEdges] = useState(PRESETS.etl.edges);
  const [run, setRun] = useState(null);
  const [running, setRunning] = useState(false);
  const [events, setEvents] = useState([]);
  const [failureRate, setFailureRate] = useState(0.25);
  const [tickMs, setTickMs] = useState(450);
  const [connectFrom, setConnectFrom] = useState(null);
  const [selected, setSelected] = useState(null);
  const [notice, setNotice] = useState(null);

  const svgRef = useRef(null);
  const dragRef = useRef(null);
  const idRef = useRef(1);
  const logRef = useRef(null);
  const runRef = useRef(null);

  const nodeById = useMemo(
    () => Object.fromEntries(nodes.map((n) => [n.id, n])),
    [nodes]
  );

  const statuses = run?.statuses ?? {};
  const statusOf = (id) => statuses[id] ?? STATUS.PENDING;

  const flash = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 2200);
  };

  const resetRun = useCallback(() => {
    setRunning(false);
    runRef.current = null;
    setRun(null);
    setEvents([]);
  }, []);

  const startRun = () => {
    if (!nodes.length) return;
    const initial = createRun(nodes);
    runRef.current = initial;
    setRun(initial);
    setEvents([{ tick: 0, type: 'run_started', nodeId: null, detail: `${nodes.length} nodes, failure rate ${Math.round(failureRate * 100)}%` }]);
    setRunning(true);
    setConnectFrom(null);
    setSelected(null);
  };

  // Tick outside React state updaters: advance() emits events, and updaters
  // must stay pure (StrictMode runs them twice → duplicated events).
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      const prev = runRef.current;
      if (!prev || prev.finished) return;
      const { state, events: newEvents } = advance(prev, nodes, edges, failureRate);
      runRef.current = state;
      setRun(state);
      if (newEvents.length) setEvents((ev) => [...ev, ...newEvents]);
      if (state.finished) setRunning(false);
    }, tickMs);
    return () => clearInterval(id);
  }, [running, nodes, edges, failureRate, tickMs]);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
  }, [events]);

  // Dragging a node must not scroll the page. touch-action is ignored inside an
  // SVG and React's touch listeners are passive, so this needs its own.
  useEffect(() => {
    const svg = svgRef.current;
    const holdPage = (e) => {
      if (dragRef.current) e.preventDefault();
    };
    svg.addEventListener('touchstart', holdPage, { passive: false });
    svg.addEventListener('touchmove', holdPage, { passive: false });
    return () => {
      svg.removeEventListener('touchstart', holdPage);
      svg.removeEventListener('touchmove', holdPage);
    };
  }, []);

  const svgPoint = (e) => {
    const r = svgRef.current.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * CANVAS_W,
      y: ((e.clientY - r.top) / r.height) * CANVAS_H,
    };
  };

  const onNodePointerDown = (e, node) => {
    e.stopPropagation();
    if (running) return;
    if (connectFrom) {
      if (connectFrom === node.id) {
        setConnectFrom(null);
        return;
      }
      if (edges.some((ed) => ed.from === connectFrom && ed.to === node.id)) {
        flash('Edge already exists');
      } else if (createsCycle(edges, connectFrom, node.id)) {
        flash('Rejected: would create a cycle');
      } else {
        setEdges((eds) => [...eds, { from: connectFrom, to: node.id }]);
        resetRun();
      }
      setConnectFrom(null);
      return;
    }
    setSelected(node.id);
    const p = svgPoint(e);
    dragRef.current = { id: node.id, dx: p.x - node.x, dy: p.y - node.y };
  };

  const onPointerMove = (e) => {
    if (!dragRef.current) return;
    const p = svgPoint(e);
    const { id, dx, dy } = dragRef.current;
    setNodes((ns) =>
      ns.map((n) =>
        n.id === id
          ? {
              ...n,
              x: Math.min(Math.max(p.x - dx, 10), CANVAS_W - NODE_W - 10),
              y: Math.min(Math.max(p.y - dy, 10), CANVAS_H - NODE_H - 10),
            }
          : n
      )
    );
  };

  const onPointerUp = () => {
    dragRef.current = null;
  };

  const addNode = () => {
    const id = `task_${idRef.current++}`;
    setNodes((ns) => [
      ...ns,
      {
        id,
        label: id,
        x: 40 + Math.random() * (CANVAS_W - NODE_W - 80),
        y: 30 + Math.random() * (CANVAS_H - NODE_H - 60),
      },
    ]);
    setSelected(id);
    resetRun();
  };

  const deleteSelected = () => {
    if (!selected) return;
    setNodes((ns) => ns.filter((n) => n.id !== selected));
    setEdges((eds) => eds.filter((e) => e.from !== selected && e.to !== selected));
    setSelected(null);
    setConnectFrom(null);
    resetRun();
  };

  const loadPreset = (key) => {
    setNodes(PRESETS[key].nodes);
    setEdges(PRESETS[key].edges);
    setSelected(null);
    setConnectFrom(null);
    resetRun();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {!running ? (
          <button
            type="button"
            onClick={startRun}
            className="inline-flex items-center gap-1.5 min-h-11 sm:min-h-0 px-4 sm:px-3 py-1.5 rounded-full bg-accent text-white text-sm font-medium hover:bg-accent-hover transition"
          >
            <Play className="h-3.5 w-3.5" /> Run DAG
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setRunning(false)}
            className="inline-flex items-center gap-1.5 min-h-11 sm:min-h-0 px-4 sm:px-3 py-1.5 rounded-full bg-accent text-white text-sm font-medium hover:bg-accent-hover transition"
          >
            <Square className="h-3.5 w-3.5" /> Stop
          </button>
        )}
        <button
          type="button"
          onClick={resetRun}
          className="inline-flex items-center gap-1.5 min-h-11 sm:min-h-0 px-4 sm:px-3 py-1.5 rounded-full border border-border text-sm hover:bg-bg-card transition"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Reset
        </button>
        <button
          type="button"
          onClick={addNode}
          disabled={running}
          className="inline-flex items-center gap-1.5 min-h-11 sm:min-h-0 px-4 sm:px-3 py-1.5 rounded-full border border-border text-sm hover:bg-bg-card transition disabled:opacity-40"
        >
          <Plus className="h-3.5 w-3.5" /> Node
        </button>
        <button
          type="button"
          onClick={() => setConnectFrom(selected ?? nodes[0]?.id ?? null)}
          disabled={running || !nodes.length}
          className={`inline-flex items-center gap-1.5 min-h-11 sm:min-h-0 px-4 sm:px-3 py-1.5 rounded-full border text-sm transition disabled:opacity-40 ${
            connectFrom
              ? 'border-accent text-accent'
              : 'border-border hover:bg-bg-card'
          }`}
        >
          <Link2 className="h-3.5 w-3.5" />
          {connectFrom ? `${connectFrom} → click target` : 'Connect'}
        </button>
        <button
          type="button"
          onClick={deleteSelected}
          disabled={running || !selected}
          className="inline-flex items-center gap-1.5 min-h-11 sm:min-h-0 px-4 sm:px-3 py-1.5 rounded-full border border-border text-sm hover:bg-bg-card transition disabled:opacity-40"
        >
          <Trash2 className="h-3.5 w-3.5" /> Delete
        </button>
        <div className="flex items-center gap-2 sm:ml-2">
          {Object.entries(PRESETS).map(([key, p]) => (
            <button
              key={key}
              type="button"
              onClick={() => loadPreset(key)}
              disabled={running}
              className="min-h-11 sm:min-h-0 px-2.5 py-1 rounded-md border border-border text-xs text-fg-muted hover:text-fg hover:bg-bg-card transition disabled:opacity-40"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-fg-muted">
        <label className="flex items-center gap-2 min-h-11 sm:min-h-0">
          failure rate
          <input
            type="range"
            min="0"
            max="80"
            value={failureRate * 100}
            onChange={(e) => setFailureRate(parseInt(e.target.value, 10) / 100)}
            className="accent-accent w-36 h-11 sm:w-28 sm:h-auto"
          />
          <span className="font-mono w-8">{Math.round(failureRate * 100)}%</span>
        </label>
        <label className="flex items-center gap-2 min-h-11 sm:min-h-0">
          speed
          <input
            type="range"
            min="100"
            max="900"
            step="50"
            value={1000 - tickMs}
            onChange={(e) => setTickMs(1000 - parseInt(e.target.value, 10))}
            className="accent-accent w-36 h-11 sm:w-28 sm:h-auto"
          />
        </label>
        <span className="font-mono">
          tick {run?.tick ?? 0} · max {MAX_RETRIES} retries, exponential backoff
        </span>
        {notice && <span className="text-rose-400 font-medium">{notice}</span>}
      </div>

      <div className="grid lg:grid-cols-[1fr_280px] gap-4">
        <div className="rounded-2xl overflow-x-auto sm:overflow-hidden border border-border bg-[#08080f]">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${CANVAS_W} ${CANVAS_H}`}
            className="w-full min-w-[760px] sm:min-w-0 block select-none sm:touch-none"
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerLeave={onPointerUp}
            onPointerCancel={onPointerUp}
            onClick={(e) => {
              // Not pointerdown: a swipe to find a node must keep the selection.
              if (e.target !== e.currentTarget) return;
              setSelected(null);
              setConnectFrom(null);
            }}
          >
            <DagEdges nodes={nodes} edges={edges} run={run} />
            {nodes.map((n) => (
              <DagNode
                key={n.id}
                node={n}
                run={run}
                outline={connectFrom === n.id ? '#a78bfa' : selected === n.id ? '#c4b5fd' : null}
                onPointerDown={(e) => onNodePointerDown(e, n)}
                className={running ? '' : 'cursor-grab'}
              />
            ))}
          </svg>
        </div>

        <div className="rounded-2xl border border-border bg-bg-card flex flex-col min-h-[200px] max-h-[420px]">
          <div className="px-4 py-2.5 border-b border-border text-xs font-mono uppercase tracking-wider text-fg-muted">
            Event log
          </div>
          <div ref={logRef} data-lenis-prevent className="flex-1 overflow-y-auto p-3 space-y-1 font-mono text-[12px] sm:text-[11px]">
            {events.length === 0 && (
              <p className="text-fg-subtle">No events yet — hit Run DAG.</p>
            )}
            {events.map((ev, i) => (
              <div key={i} className="flex gap-2">
                <span className="text-fg-subtle shrink-0">t{String(ev.tick).padStart(2, '0')}</span>
                <span className={EVENT_COLOR[ev.type] ?? 'text-fg-muted'}>
                  {ev.type}
                </span>
                <span className="text-fg-muted truncate">
                  {ev.nodeId ?? ''}
                  {ev.detail ? ` — ${ev.detail}` : ''}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <p className="text-sm sm:text-xs text-fg-muted">
        <span className="sm:hidden">Swipe sideways to see the whole graph. </span>
        Drag nodes to arrange. Select a node, hit Connect, click a target to add a
        dependency — cycles are rejected. Nodes run when all upstream dependencies
        succeed; failures retry with exponential backoff, then mark downstream tasks
        skipped. Modeled on the event-driven DAG orchestrator I work on professionally.
      </p>
    </div>
  );
};

export default DagPlayground;
