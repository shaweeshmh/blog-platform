// Small drawings for pages that would otherwise be almost empty. They're drawn
// with the theme's colors, so they follow light and dark mode.

const outline = "stroke-fg";

function Sheet({ lines }: { lines: string[] }) {
  return (
    <>
      <path
        d="M90 34h50l20 20v74a10 10 0 0 1-10 10H90a10 10 0 0 1-10-10V44a10 10 0 0 1 10-10z"
        className={`fill-page ${outline}`}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <path
        d="M140 34v14a6 6 0 0 0 6 6h14"
        fill="none"
        className={outline}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      {lines.map((d) => (
        <path
          key={d}
          d={d}
          className="stroke-line"
          strokeWidth={5}
          strokeLinecap="round"
        />
      ))}
    </>
  );
}

function Sparkle({ x, y }: { x: number; y: number }) {
  return (
    <path
      d={`M${x} ${y - 6}v12M${x - 6} ${y}h12`}
      className="stroke-brand"
      strokeWidth={3}
      strokeLinecap="round"
    />
  );
}

/** A pencil whose tip is at 0,0, pointing down. Place it with `transform`. */
function Pencil({ transform }: { transform: string }) {
  return (
    <g transform={transform} strokeWidth={3} strokeLinejoin="round">
      <path
        d="M-7-78v-6a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v6z"
        className={`fill-love/60 ${outline}`}
      />
      <rect
        x={-7}
        y={-78}
        width={14}
        height={8}
        className={`fill-line ${outline}`}
      />
      <rect
        x={-7}
        y={-70}
        width={14}
        height={54}
        className={`fill-brand ${outline}`}
      />
      <path d="M-7-16 0 0l7-16z" className={`fill-page ${outline}`} />
      <path
        d="M-2.6-6 0 0l2.6-6z"
        className="fill-fg stroke-fg"
        strokeWidth={1}
      />
    </g>
  );
}

/** A blank page with a pencil starting the first line. */
export function BlankPageIllustration() {
  return (
    <svg aria-hidden viewBox="0 0 240 180" fill="none" className="w-full">
      <circle cx={120} cy={90} r={72} className="fill-brand-soft" />
      <Sheet lines={[]} />
      <path
        d="M95 74h33"
        className="stroke-brand"
        strokeWidth={5}
        strokeLinecap="round"
      />
      <Pencil transform="translate(130 76) rotate(35)" />
      <Sparkle x={56} y={54} />
      <Sparkle x={184} y={130} />
    </svg>
  );
}

/** A page of text under a magnifying glass that finds nothing. */
export function NotFoundIllustration() {
  return (
    <svg aria-hidden viewBox="0 0 240 180" fill="none" className="w-full">
      <circle cx={120} cy={90} r={72} className="fill-brand-soft" />
      <Sheet lines={["M95 64h50", "M95 80h50", "M95 96h34", "M95 112h22"]} />
      <path
        d="M171 129l17 17"
        className={outline}
        strokeWidth={9}
        strokeLinecap="round"
      />
      <circle
        cx={152}
        cy={110}
        r={25}
        className={`fill-page ${outline}`}
        strokeWidth={3}
      />
      <path
        d="M145 103a7 7 0 1 1 9.5 6.5c-1.7.7-2.5 1.8-2.5 3.5v1.5"
        className="stroke-brand"
        strokeWidth={3.5}
        strokeLinecap="round"
      />
      <circle cx={152} cy={121} r={2.2} className="fill-brand" />
      <Sparkle x={58} y={60} />
    </svg>
  );
}

/** A pencil snapped in two. */
export function BrokenPencilIllustration() {
  const jagged = "l3.5 5 3.5-6 3.5 6 3.5-5";
  return (
    <svg aria-hidden viewBox="0 0 240 180" fill="none" className="w-full">
      <circle cx={120} cy={90} r={72} className="fill-brand-soft" />
      <g
        transform="translate(70 140) rotate(48)"
        strokeWidth={3}
        strokeLinejoin="round"
      >
        <path
          d={`M-7-16v-40${jagged}v40z`}
          className={`fill-brand ${outline}`}
        />
        <path d="M-7-16 0 0l7-16z" className={`fill-page ${outline}`} />
        <path
          d="M-2.6-6 0 0l2.6-6z"
          className="fill-fg stroke-fg"
          strokeWidth={1}
        />
      </g>
      <g
        transform="translate(104 101) rotate(60)"
        strokeWidth={3}
        strokeLinejoin="round"
      >
        <path
          d={`M-7-28${jagged}v-44h-14z`}
          className={`fill-brand ${outline}`}
        />
        <rect
          x={-7}
          y={-80}
          width={14}
          height={8}
          className={`fill-line ${outline}`}
        />
        <path
          d="M-7-80v-6a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v6z"
          className={`fill-love/60 ${outline}`}
        />
      </g>
      <path
        d="M106 86l-8-6M114 80l-3-10M124 80l3-10"
        className="stroke-brand"
        strokeWidth={3}
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * A paint stroke to sit behind a short heading. It stretches to fit. The
 * filter pushes the paint sideways by a different amount on each thin
 * horizontal band, so the two ends break up into bristle streaks like a dry
 * brush, while the top and bottom edges stay as drawn.
 */
export function BrushStroke() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 300 60"
      preserveAspectRatio="none"
      className="absolute inset-0 -z-10 size-full -rotate-1 overflow-visible"
    >
      <filter id="brush-fray" x="-15%" y="0" width="130%" height="100%">
        <feTurbulence
          type="fractalNoise"
          baseFrequency="0.002 0.3"
          numOctaves={2}
          seed={8}
          result="noise"
        />
        <feColorMatrix
          in="noise"
          values="1 0 0 0 0 0 0 0 0 0.5 0 0 0 0 0 0 0 0 0 1"
          result="sideways"
        />
        <feDisplacementMap
          in="SourceGraphic"
          in2="sideways"
          scale={40}
          xChannelSelector="R"
          yChannelSelector="G"
        />
      </filter>
      <path
        d="M14 16C70 10 160 12 220 11s62 0 70 2c5 8 5 28-2 36-60 4-150 5-210 3s-56-1-66-4c-6-9-5-24 2-32z"
        className="fill-brush"
        filter="url(#brush-fray)"
      />
    </svg>
  );
}
