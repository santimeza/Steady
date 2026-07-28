import { Person } from './scenePeople';

const W = 900;
const H = 420;
const GROUND = 380;

function Windows({ x, y, w, h, rows, cols }) {
  const cw = (w - 20) / cols;
  const rh = (h - 30) / rows;
  const cells = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      cells.push(<rect key={`${r}-${c}`} x={x + 10 + c * cw} y={y + 15 + r * rh} width={cw * 0.6} height={rh * 0.55} fill="#6C93B8" opacity="0.7" />);
    }
  }
  return <>{cells}</>;
}

export default function TightropeWalker({ withinBuffer = true, daysBalanced = 0 }) {
  const lb = { x: 10, y: 40, w: 130, h: GROUND - 40 };
  const rb = { x: W - 140, y: 20, w: 130, h: GROUND - 20 };
  const ropeY = 130;
  const midX = W / 2;

  return (
    <div className="relative w-full aspect-[15/7] overflow-hidden rounded-sm bg-[#F1ECDD] border border-line">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-full" role="img" aria-label={withinBuffer ? 'Balancing on the rope' : 'Lost balance'}>
        <line x1="0" y1={GROUND} x2={W} y2={GROUND} stroke="#1B1B18" strokeWidth="4" />

        {/* two skyscrapers with the rope strung between them */}
        <rect x={lb.x} y={lb.y} width={lb.w} height={lb.h} fill="#FAF7EF" stroke="#1B1B18" strokeWidth="5" />
        <Windows {...lb} rows={8} cols={3} />
        <rect x={rb.x} y={rb.y} width={rb.w} height={rb.h} fill="#FAF7EF" stroke="#1B1B18" strokeWidth="5" />
        <Windows {...rb} rows={9} cols={3} />
        <line x1={lb.x + lb.w} y1={ropeY} x2={rb.x} y2={ropeY} stroke="#1B1B18" strokeWidth="4" />

        {/* crowd below, a deliberately varied cast watching from the ground —
            kept clear of the two building footprints (x 10-140 and 760-890) */}
        <Person pose="stroller_push" x={148} y={GROUND} scale={0.85}>
          <rect x="20" y="-30" width="24" height="18" rx="7" fill="#E8C468" stroke="#1B1B18" strokeWidth="3" />
          <circle cx="26" cy="-4" r="6" fill="#1B1B18" />
          <circle cx="40" cy="-4" r="6" fill="#1B1B18" />
        </Person>

        <Person pose="stand" x={232} y={GROUND} scale={0.85} />
        <Person pose="kid" x={258} y={GROUND} scale={0.7} />

        <Person pose="cane_lean" x={330} y={GROUND} scale={0.85}>
          <line x1="-10" y1="-18" x2="-14" y2="2" stroke="#1B1B18" strokeWidth="4" strokeLinecap="round" />
        </Person>

        <Person pose="sign_hold" x={415} y={GROUND} scale={0.85}>
          <rect x="-6" y="-78" width="34" height="20" fill="#3DA35D" stroke="#1B1B18" strokeWidth="3" />
        </Person>

        <Person pose="worried" x={498} y={GROUND} scale={0.85} />

        <Person pose="camera_shoulder" x={581} y={GROUND} scale={0.85}>
          <rect x="10" y="-42" width="20" height="14" fill="#1B1B18" />
        </Person>

        <Person pose="phone_up" x={664} y={GROUND} scale={0.85}>
          <rect x="6" y="-58" width="10" height="16" fill="#2F5D8A" stroke="#1B1B18" strokeWidth="2" />
        </Person>

        <Person pose="stand" x={740} y={GROUND} scale={0.85} />

        {/* the balancer: only this figure animates */}
        {withinBuffer ? (
          <g style={{ transformOrigin: `${midX}px ${ropeY}px`, animation: 'tightrope-sway 2.4s ease-in-out infinite' }}>
            <Person pose="balance_body" x={midX} y={ropeY + 18} scale={1.1}>
              <path d="M-30,-38 L30,-38" stroke="#1B1B18" strokeWidth="8" strokeLinecap="round" />
            </Person>
          </g>
        ) : (
          <g style={{ transformOrigin: `${midX}px ${ropeY}px`, animation: 'tightrope-fall 1.6s ease-in forwards' }}>
            <Person pose="balance_body" x={midX} y={ropeY + 18} scale={1.1}>
              <path d="M-30,-38 L30,-38" stroke="#1B1B18" strokeWidth="8" strokeLinecap="round" />
            </Person>
          </g>
        )}
      </svg>

      <div className="absolute bottom-2 right-3 font-mono text-xs text-ink/75">
        {daysBalanced} day{daysBalanced === 1 ? '' : 's'} balanced
      </div>

      <style>{`
        @keyframes tightrope-sway {
          0%, 100% { transform: rotate(0deg); }
          25% { transform: rotate(4deg); }
          75% { transform: rotate(-4deg); }
        }
        @keyframes tightrope-fall {
          0% { transform: rotate(0deg) translateY(0); }
          100% { transform: rotate(70deg) translateY(140px); }
        }
      `}</style>
    </div>
  );
}
