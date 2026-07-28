import { Person, Helmet } from './scenePeople';

const W = 900;
const H = 380;
const GROUND = 330;
const WALL_X = 660;
const WALL_FULL_W = W - WALL_X;

function CompletionStill() {
  // A mine cart overflowing with gold, gems, and ore — the one moment this
  // whole set of scenes uses real color, as a deliberate payoff.
  const gems = [
    { x: 65, y: -55, r: 11, c: '#3DA35D', shape: 'diamond' },
    { x: 95, y: -70, r: 13, c: '#E8C468', shape: 'diamond' },
    { x: 45, y: -35, r: 10, c: '#C1666B', shape: 'circle' },
    { x: 30, y: -60, r: 8, c: '#6C93B8', shape: 'circle' },
    { x: 55, y: -25, r: 9, c: '#6C93B8', shape: 'circle' },
    { x: 75, y: -20, r: 9, c: '#E8C468', shape: 'circle' },
    { x: 125, y: -45, r: 12, c: '#C1666B', shape: 'diamond' },
    { x: 145, y: -20, r: 8, c: '#6C93B8', shape: 'circle' },
    { x: 110, y: -15, r: 8, c: '#E8C468', shape: 'circle' },
    { x: 18, y: -30, r: 9, c: '#C1666B', shape: 'circle' },
  ];
  return (
    <svg viewBox="0 0 450 240" className="w-full h-full" role="img" aria-label="Mine cart overflowing with treasure">
      <rect width="450" height="240" fill="#F1ECDD" />
      <line x1="0" y1="205" x2="450" y2="205" stroke="#1B1B18" strokeWidth="4" />
      <g transform="translate(225,205)">
        <rect x="-70" y="-55" width="140" height="50" rx="6" fill="none" stroke="#1B1B18" strokeWidth="7" />
        <circle cx="-45" cy="-2" r="12" fill="#1B1B18" />
        <circle cx="45" cy="-2" r="12" fill="#1B1B18" />
        {gems.map((g, i) =>
          g.shape === 'diamond' ? (
            <rect key={i} x={g.x - 100 - g.r} y={g.y - g.r} width={g.r * 2} height={g.r * 2} fill={g.c} stroke="#1B1B18" strokeWidth="1.5" transform={`rotate(45 ${g.x - 100} ${g.y})`} />
          ) : (
            <circle key={i} cx={g.x - 100} cy={g.y} r={g.r} fill={g.c} stroke="#1B1B18" strokeWidth="1.5" />
          )
        )}
        {[[-70, -110], [60, -100], [0, -130]].map(([sx, sy], i) => (
          <path key={i} d={`M${sx - 6},${sy} L${sx + 6},${sy} M${sx},${sy - 6} L${sx},${sy + 6}`} stroke="#E8C468" strokeWidth="3" strokeLinecap="round" />
        ))}
      </g>
    </svg>
  );
}

export default function MiningCrew({ percent = 0 }) {
  const chipped = Math.max(0, Math.min(100, percent));

  if (chipped >= 100) {
    return (
      <div className="relative w-full aspect-[15/8] overflow-hidden rounded-sm bg-[#F1ECDD] border border-line">
        <CompletionStill />
      </div>
    );
  }

  const remainingWidth = WALL_FULL_W * (1 - chipped / 100);
  const clipX = WALL_X + (WALL_FULL_W - remainingWidth);
  const tool = (
    <>
      <path d="M26,-46 L44,-58" stroke="#1B1B18" strokeWidth="5" strokeLinecap="round" />
      <path d="M38,-64 L50,-52" stroke="#1B1B18" strokeWidth="7" strokeLinecap="round" />
    </>
  );

  return (
    <div className="relative w-full aspect-[15/8] overflow-hidden rounded-sm bg-[#F1ECDD] border border-line">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-full" role="img" aria-label={`Mining progress: ${Math.round(chipped)} percent`}>
        <defs>
          <clipPath id="rockClip">
            <rect x={clipX} y="70" width={Math.max(0, remainingWidth)} height={GROUND - 70} />
          </clipPath>
          <clipPath id="drillShaft">
            <rect x={WALL_X - 66} y={GROUND - 59} width="66" height="28" />
          </clipPath>
        </defs>

        {/* cave ceiling */}
        <g fill="#C9C2AC">
          {[[60, 26], [140, 18], [700, 22], [820, 16], [400, 20]].map(([cx, h], i) => (
            <path key={i} d={`M${cx - 14},0 L${cx},${h} L${cx + 14},0 Z`} />
          ))}
        </g>

        <line x1="0" y1={GROUND} x2={W} y2={GROUND} stroke="#1B1B18" strokeWidth="4" />
        <line x1="20" y1={GROUND + 8} x2="640" y2={GROUND + 8} stroke="#1B1B18" strokeWidth="3" />
        {Array.from({ length: Math.floor((640 - 20) / 24) }).map((_, i) => (
          <line key={i} x1={20 + i * 24} y1={GROUND + 4} x2={20 + i * 24} y2={GROUND + 12} stroke="#1B1B18" strokeWidth="3" />
        ))}

        {/* rock wall, eaten away from the drill's side as progress grows */}
        <g clipPath="url(#rockClip)">
          <rect x={WALL_X} y="70" width={WALL_FULL_W} height={GROUND - 70} fill="#C9C2AC" />
        </g>
        {chipped > 0 && <rect x={WALL_X} y={GROUND - 4} width={WALL_FULL_W - Math.max(0, remainingWidth)} height="4" fill="#3DA35D" />}

        {/* digging crew */}
        <ellipse cx="90" cy="322" rx="34" ry="9" fill="#DCD4BC" />
        <Person pose="dig" x={90} y={GROUND} scale={1}>
          <Helmet x={6} y={-60} />
          {tool}
        </Person>
        <ellipse cx="195" cy="322" rx="30" ry="9" fill="#DCD4BC" />
        <Person pose="dig" x={195} y={GROUND} scale={0.9} flip>
          <Helmet x={6} y={-60} color="#C1666B" />
          {tool}
        </Person>

        {/* manager, directing the operation from a crate */}
        <rect x="325" y={GROUND - 24} width="44" height="24" fill="none" stroke="#1B1B18" strokeWidth="4" />
        <Person pose="point" x={347} y={GROUND - 24} scale={1.05}>
          <Helmet x={0} y={-56} color="#2F5D8A" />
        </Person>

        {/* cart of cleared ore being pushed toward the entrance */}
        <g>
          <rect x="470" y={GROUND - 26} width="70" height="26" rx="3" fill="none" stroke="#1B1B18" strokeWidth="6" />
          {[[484, GROUND - 28, 7, '#E8C468'], [500, GROUND - 32, 8, '#C1666B'], [516, GROUND - 28, 7, '#3DA35D'], [528, GROUND - 30, 6, '#E8C468']].map(
            ([cx, cy, r, c], i) => (
              <circle key={i} cx={cx} cy={cy} r={r} fill={c} stroke="#1B1B18" strokeWidth="1.5" />
            )
          )}
          <circle cx="486" cy={GROUND - 2} r="9" fill="#1B1B18" />
          <circle cx="524" cy={GROUND - 2} r="9" fill="#1B1B18" />
        </g>
        <Person pose="push" x={446} y={GROUND} scale={1}>
          <Helmet x={4} y={-50} />
        </Person>

        {/* drill rig */}
        <rect x="700" y={GROUND - 60} width="120" height="40" rx="6" fill="#E8C468" stroke="#1B1B18" strokeWidth="5" />
        <rect x="714" y={GROUND - 98} width="50" height="40" rx="4" fill="#FAF7EF" stroke="#1B1B18" strokeWidth="5" />
        <rect x="690" y={GROUND - 22} width="140" height="22" rx="6" fill="#1B1B18" />
        {Array.from({ length: 7 }).map((_, i) => (
          <circle key={i} cx={696 + i * 20} cy={GROUND - 11} r="9" fill="#3a3a36" />
        ))}
        <Person pose="drive" x={739} y={GROUND - 62} scale={0.55} />
        <rect x={WALL_X - 66} y={GROUND - 53} width="66" height="16" rx="6" fill="#1B1B18" />

        {/* drill bit: a repeating chevron pattern scrolling toward the wall reads as
            a spinning auger boring in, without needing a literal 2D rotation */}
        <g clipPath="url(#drillShaft)" style={{ animation: 'drill-scroll 0.7s linear infinite' }}>
          {Array.from({ length: 8 }).map((_, i) => {
            const bx = WALL_X - 8 - i * 16;
            return <path key={i} d={`M${bx},${GROUND - 59} L${bx - 10},${GROUND - 45} L${bx},${GROUND - 31}`} fill="none" stroke="#1B1B18" strokeWidth="4" />;
          })}
        </g>

        {/* spotter, guiding the drill in */}
        <Person pose="point" x={850} y={GROUND} scale={1} flip>
          <Helmet x={-6} y={-60} color="#E8C468" />
        </Person>
      </svg>

      <style>{`
        @keyframes drill-scroll {
          from { transform: translateX(0); }
          to { transform: translateX(-16px); }
        }
      `}</style>
    </div>
  );
}
