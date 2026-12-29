import { STATUS } from './engine';

// SVG pieces shared by the playground and its preview on the Lab page.
export const NODE_W = 132;
export const NODE_H = 44;

const STATUS_STYLE = {
  [STATUS.PENDING]: { fill: 'rgba(120,120,140,0.12)', stroke: 'rgba(140,140,160,0.5)', text: 'PENDING', dot: '#8c8ca0' },
  [STATUS.QUEUED]: { fill: 'rgba(56,189,248,0.12)', stroke: '#38bdf8', text: 'QUEUED', dot: '#38bdf8' },
  [STATUS.RUNNING]: { fill: 'rgba(251,191,36,0.14)', stroke: '#fbbf24', text: 'RUNNING', dot: '#fbbf24' },
  [STATUS.SUCCESS]: { fill: 'rgba(52,211,153,0.14)', stroke: '#34d399', text: 'SUCCESS', dot: '#34d399' },
  [STATUS.RETRYING]: { fill: 'rgba(251,146,60,0.14)', stroke: '#fb923c', text: 'RETRYING', dot: '#fb923c' },
  [STATUS.FAILED]: { fill: 'rgba(251,113,133,0.14)', stroke: '#fb7185', text: 'FAILED', dot: '#fb7185' },
  [STATUS.UPSTREAM_FAILED]: { fill: 'rgba(120,120,140,0.08)', stroke: 'rgba(140,140,160,0.35)', text: 'SKIPPED', dot: '#6b6b80' },
};

const statusIn = (run, id) => run?.statuses[id] ?? STATUS.PENDING;

const edgePath = (a, b) => {
  const x1 = a.x + NODE_W;
  const y1 = a.y + NODE_H / 2;
  const x2 = b.x;
  const y2 = b.y + NODE_H / 2;
  const mx = (x1 + x2) / 2;
  return `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`;
};

const edgeStroke = (fromStatus) => {
  if (fromStatus === STATUS.SUCCESS) return '#34d399';
  if (fromStatus === STATUS.FAILED) return '#fb7185';
  return 'rgba(140,140,160,0.4)';
};

export const DagEdges = ({ nodes, edges, run }) => {
  const nodeById = Object.fromEntries(nodes.map((n) => [n.id, n]));
  return (
    <>
      <defs>
        <marker
          id="dag-arrow"
          viewBox="0 0 10 10"
          refX="9"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto-start-reverse"
        >
          <path d="M 0 0 L 10 5 L 0 10 z" fill="rgba(160,160,180,0.7)" />
        </marker>
      </defs>
      {edges
        .filter((e) => nodeById[e.from] && nodeById[e.to])
        .map((e) => (
          <path
            key={`${e.from}->${e.to}`}
            d={edgePath(nodeById[e.from], nodeById[e.to])}
            fill="none"
            stroke={edgeStroke(statusIn(run, e.from))}
            strokeWidth="1.5"
            markerEnd="url(#dag-arrow)"
          />
        ))}
    </>
  );
};

// `outline` overrides the status colour, for a selected node.
export const DagNode = ({ node, run, outline, ...groupProps }) => {
  const status = statusIn(run, node.id);
  const st = STATUS_STYLE[status];
  return (
    <g transform={`translate(${node.x}, ${node.y})`} {...groupProps}>
      <rect
        width={NODE_W}
        height={NODE_H}
        rx="10"
        fill={st.fill}
        stroke={outline ?? st.stroke}
        strokeWidth={outline ? 2 : 1.2}
        strokeDasharray={status === STATUS.UPSTREAM_FAILED ? '4 3' : 'none'}
      />
      <circle cx="16" cy={NODE_H / 2} r="4" fill={st.dot}>
        {status === STATUS.RUNNING && (
          <animate attributeName="opacity" values="1;0.25;1" dur="0.9s" repeatCount="indefinite" />
        )}
      </circle>
      <text
        x="30"
        y={NODE_H / 2 - 3}
        fill="rgba(235,235,245,0.92)"
        fontSize="11.5"
        fontFamily="JetBrains Mono, monospace"
      >
        {node.label.length > 15 ? `${node.label.slice(0, 14)}…` : node.label}
      </text>
      <text
        x="30"
        y={NODE_H / 2 + 11}
        fill={st.dot}
        fontSize="8.5"
        fontFamily="JetBrains Mono, monospace"
        letterSpacing="0.08em"
      >
        {st.text}
        {run?.attempts[node.id] > 0 && status !== STATUS.SUCCESS ? ` ·${run.attempts[node.id]}` : ''}
      </text>
    </g>
  );
};
