// The MA monogram from components/icons/Logo.jsx, redrawn in block characters:
// the A leans on the M's right leg, with the closing dot.
const ROWS = [
  '██▄     ▄██    ▄█▄        ',
  '████▄ ▄████   ██▀██       ',
  '██ ▀███▀ ██  ██▀ ▀██      ',
  '██   ▀   ██ ██▄▄▄▄▄██     ',
  '██       ████▀▀▀▀▀▀▀██    ',
  '██       ███         ██ ██',
];

// Web fonts often lack block glyphs, and a fallback font has its own width.
// Drawing the gaps as invisible blocks keeps every cell in the same font.
const cells = (row) => row.split(/( +)/).filter(Boolean);

const AsciiLogo = () => (
  <div role="img" aria-label="MA. logo" className="w-fit select-none">
    <pre
      aria-hidden="true"
      className="text-[11px] leading-none bg-gradient-to-br from-accent to-accent-hover bg-clip-text text-transparent"
      style={{ fontFamily: '"DejaVu Sans Mono", Menlo, Consolas, "Liberation Mono", monospace' }}
    >
      {ROWS.map((row, i) => (
        <span key={i} className="block">
          {cells(row).map((run, j) =>
            run.startsWith(' ') ? (
              <span key={j} className="invisible">
                {'█'.repeat(run.length)}
              </span>
            ) : (
              run
            )
          )}
        </span>
      ))}
    </pre>
  </div>
);

export default AsciiLogo;
