// Shared "person" primitive for the big busy-scene illustrations (mining,
// construction, tightrope). Same solid-black, no-face, thick-stroke
// vocabulary as Badge.jsx, just posed for scene-specific actions. Keeping
// this in one place means all three scenes draw from the same validated
// pose set instead of each re-inventing stick figures.

export const STROKE = 8;
export const HEAD_R = 12;

// Each pose: [array of limb path 'd' strings, head cx, head cy] in a local
// unit frame roughly centered on the hip, feet around y=+20, head around
// y=-56. Individual props (helmets, tools, signs, etc.) are layered on as
// children positioned in this same local frame, near the relevant limb tip.
export const POSES = {
  stand: [['M0,-10 L-12,20', 'M0,-10 L12,20', 'M0,-40 L0,-10', 'M0,-32 L-16,-14', 'M0,-32 L16,-14'], 0, -56],
  dig: [['M0,-10 L-14,18', 'M0,-10 L14,18', 'M0,-36 L4,-10', 'M4,-30 L-14,-20', 'M4,-32 L26,-46'], 6, -60],
  push: [['M0,-10 L-14,20', 'M0,-10 L16,18', 'M0,-38 L10,-10', 'M8,-24 L28,-16', 'M8,-26 L26,-32'], 4, -50],
  point: [['M0,-10 L-12,20', 'M0,-10 L12,20', 'M0,-40 L0,-10', 'M0,-32 L-16,-16', 'M0,-32 L28,-40'], 0, -56],
  sit_beam: [['M0,0 L-18,22', 'M0,0 L18,22', 'M0,-30 L0,0', 'M0,-24 L-14,-10', 'M0,-24 L14,-10'], 0, -46],
  drive: [['M0,-8 L-10,14', 'M0,-8 L10,14', 'M0,-34 L0,-8', 'M0,-28 L-14,-14', 'M0,-28 L14,-16'], 0, -50],
  walk: [['M0,-12 L-16,10 L-22,16', 'M0,-12 L14,18', 'M0,-38 L0,-12', 'M0,-30 L-14,-16', 'M0,-30 L12,-20'], -3, -50],
  stroller_push: [['M0,-8 L-12,20', 'M0,-8 L14,18', 'M0,-36 L6,-8', 'M4,-20 L22,-14', 'M4,-24 L22,-26'], 3, -50],
  cane_lean: [['M-4,-8 L-16,18', 'M-4,-8 L6,18', 'M-4,-32 L-4,-8', 'M-4,-24 L10,-2', 'M-4,-26 L-16,-10'], -8, -44],
  sign_hold: [['M0,-10 L-12,20', 'M0,-10 L12,20', 'M0,-40 L0,-10', 'M0,-32 L-10,-18', 'M0,-32 L10,-60'], 0, -56],
  camera_shoulder: [['M0,-10 L-12,20', 'M0,-10 L12,20', 'M0,-38 L0,-10', 'M0,-30 L14,-38', 'M0,-30 L-14,-20'], 0, -54],
  phone_up: [['M0,-10 L-12,20', 'M0,-10 L12,20', 'M0,-38 L0,-10', 'M0,-32 L12,-52', 'M0,-32 L-12,-18'], 0, -54],
  worried: [['M0,-14 L-12,16', 'M0,-14 L12,16', 'M0,-36 L0,-14', 'M0,-30 L-12,-42', 'M0,-30 L12,-42'], 4, -48],
  kid: [['M0,-6 L-8,12', 'M0,-6 L8,12', 'M0,-22 L0,-6', 'M0,-18 L-10,-8', 'M0,-18 L10,-8'], 0, -32],
  // legs + torso only, no arms — used when a wide balance-bar is added separately
  balance_body: [['M0,-10 L-12,20', 'M0,-10 L12,20', 'M0,-40 L0,-10'], 0, -56],
};

export function Person({ pose, x, y, scale = 1, flip = false, color = '#1B1B18', children, style }) {
  const [paths, hx, hy] = POSES[pose];
  const sx = flip ? -scale : scale;
  return (
    <g transform={`translate(${x},${y}) scale(${sx},${scale})`} style={style}>
      <g stroke={color} strokeWidth={STROKE} fill="none" strokeLinecap="round" strokeLinejoin="round">
        {paths.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
      <circle cx={hx} cy={hy} r={HEAD_R} fill={color} />
      {children}
    </g>
  );
}

// A few small reusable prop shapes, positioned in the same local frame as
// the pose they're attached to (pass as children of <Person>).
export function Helmet({ x = 0, y = -60, color = '#E8C468' }) {
  return <path d={`M${x - 13},${y - 2} a13,11 0 0 1 26,0 z`} fill={color} stroke="#1B1B18" strokeWidth="2" />;
}
