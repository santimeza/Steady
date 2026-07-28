import { Person, Helmet } from './scenePeople';

const W = 900;
const H = 380;
const GROUND = 330;
const TOWER_X = 560;
const TOWER_W = 160;
const FLOOR_H = 34;
const MAX_FLOORS = 7;

function CompletionStill() {
  // Recreation of "Lunch Atop a Skyscraper" — a row of workers on a beam,
  // legs dangling, high above a faint skyline.
  const n = 7;
  return (
    <svg viewBox="0 0 450 240" className="w-full h-full" role="img" aria-label="Workers having lunch atop the finished skyscraper">
      <rect width="450" height="240" fill="#F1ECDD" />
      <g fill="#D9D2C0">
        {[[20, 40, 90], [70, 50, 130], [140, 35, 70], [360, 45, 110], [410, 30, 80]].map(([x, w, h], i) => (
          <rect key={i} x={x} y={240 - h} width={w} height={h} />
        ))}
      </g>
      <rect x="20" y="108" width="410" height="14" fill="none" stroke="#1B1B18" strokeWidth="5" />
      {Array.from({ length: n }).map((_, i) => {
        const x = 55 + i * ((450 - 110) / (n - 1));
        return (
          <Person key={i} pose="sit_beam" x={x} y={114} scale={0.7} flip={i % 2 === 0}>
            {i === 2 && <rect x="-30" y="-8" width="18" height="10" fill="#E8C468" />}
            {i === 4 && <path d="M10,-10 L22,-10" stroke="#1B1B18" strokeWidth="4" strokeLinecap="round" />}
          </Person>
        );
      })}
    </svg>
  );
}

export default function ConstructionCrew({ percent = 0 }) {
  const built = Math.max(0, Math.min(100, percent));

  if (built >= 100) {
    return (
      <div className="relative w-full aspect-[15/8] overflow-hidden rounded-sm bg-[#F1ECDD] border border-line">
        <CompletionStill />
      </div>
    );
  }

  const filledFloors = Math.round((built / 100) * MAX_FLOORS);
  const topY = GROUND - filledFloors * FLOOR_H;
  const craneX = 500;
  const cableX = craneX - 150;

  return (
    <div className="relative w-full aspect-[15/8] overflow-hidden rounded-sm bg-[#F1ECDD] border border-line">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-full" role="img" aria-label={`Building progress: ${Math.round(built)} percent`}>
        <defs>
          <clipPath id="drumClip">
            <ellipse cx="375" cy={GROUND - 52} rx="26" ry="20" />
          </clipPath>
        </defs>

        <line x1="0" y1={GROUND} x2={W} y2={GROUND} stroke="#1B1B18" strokeWidth="4" />

        {/* skyscraper under construction */}
        {Array.from({ length: MAX_FLOORS }).map((_, i) => {
          const y = GROUND - (i + 1) * FLOOR_H;
          const filled = i < filledFloors;
          return filled ? (
            <g key={i}>
              <rect x={TOWER_X} y={y} width={TOWER_W} height={FLOOR_H - 2} fill="#FAF7EF" stroke="#1B1B18" strokeWidth="3" />
              {Array.from({ length: 5 }).map((_, wi) => (
                <rect key={wi} x={TOWER_X + 14 + wi * 30} y={y + 8} width="16" height="16" fill="#6C93B8" opacity="0.8" />
              ))}
            </g>
          ) : (
            <rect key={i} x={TOWER_X} y={y} width={TOWER_W} height={FLOOR_H - 2} fill="none" stroke="#1B1B18" strokeWidth="2" opacity="0.35" strokeDasharray="6,5" />
          );
        })}

        {/* workers on the beam currently being built */}
        <Person pose="sit_beam" x={TOWER_X + 40} y={topY} scale={0.85}>
          <Helmet x={0} y={-46} />
        </Person>
        <Person pose="sit_beam" x={TOWER_X + 110} y={topY} scale={0.85} flip>
          <Helmet x={0} y={-46} color="#C1666B" />
        </Person>

        {/* crane, mast + jib + cable holding a beam mid-transport */}
        <rect x={craneX - 6} y="40" width="12" height={GROUND - 40} fill="#1B1B18" />
        {Array.from({ length: 8 }).map((_, i) => {
          const by = 60 + i * 34;
          if (by > GROUND - 30) return null;
          return (
            <g key={i}>
              <path d={`M${craneX - 6},${by} L${craneX + 6},${by + 24}`} stroke="#E8C468" strokeWidth="3" />
              <path d={`M${craneX + 6},${by} L${craneX - 6},${by + 24}`} stroke="#E8C468" strokeWidth="3" />
            </g>
          );
        })}
        <path d={`M${craneX},44 L${craneX - 230},70`} stroke="#1B1B18" strokeWidth="9" strokeLinecap="round" />
        <path d={`M${craneX},44 L${craneX + 60},60`} stroke="#1B1B18" strokeWidth="9" strokeLinecap="round" />
        <rect x={craneX - 30} y="40" width="36" height="26" fill="#E8C468" stroke="#1B1B18" strokeWidth="4" />
        <Person pose="drive" x={craneX - 13} y={62} scale={0.55} />
        <line x1={cableX} y1="66" x2={cableX} y2="150" stroke="#1B1B18" strokeWidth="3" />
        <rect x={cableX - 45} y="150" width="90" height="14" fill="#C1666B" stroke="#1B1B18" strokeWidth="4" />

        {/* ground crew */}
        <Person pose="point" x={90} y={GROUND} scale={1.05}>
          <Helmet x={0} y={-56} color="#2F5D8A" />
        </Person>
        <Person pose="walk" x={180} y={GROUND} scale={0.95}>
          <Helmet x={-3} y={-50} />
        </Person>
        <Person pose="dig" x={260} y={GROUND} scale={0.9}>
          <Helmet x={6} y={-60} color="#C1666B" />
        </Person>

        {/* cement truck, drum is the one animated element */}
        <rect x="330" y={GROUND - 40} width="70" height="30" rx="4" fill="#E8C468" stroke="#1B1B18" strokeWidth="5" />
        <rect x="304" y={GROUND - 30} width="26" height="20" fill="#FAF7EF" stroke="#1B1B18" strokeWidth="4" />
        <circle cx="316" cy={GROUND - 4} r="9" fill="#1B1B18" />
        <circle cx="350" cy={GROUND - 4} r="9" fill="#1B1B18" />
        <circle cx="385" cy={GROUND - 4} r="9" fill="#1B1B18" />
        <ellipse cx="375" cy={GROUND - 52} rx="26" ry="20" fill="#C1666B" stroke="#1B1B18" strokeWidth="4" />
        <g clipPath="url(#drumClip)" style={{ transformOrigin: '375px ' + (GROUND - 52) + 'px', animation: 'drum-spin 2.4s linear infinite' }}>
          {[-2, -1, 0, 1, 2].map((i) => (
            <line key={i} x1={375 + i * 14 - 20} y1={GROUND - 52 - 24} x2={375 + i * 14 + 10} y2={GROUND - 52 + 24} stroke="#1B1B18" strokeWidth="5" />
          ))}
        </g>
      </svg>

      <style>{`
        @keyframes drum-spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
