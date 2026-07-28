// Static (non-animated) badge art. Every achievement uses the same solid
// black, faceless stick-figure vocabulary as the three big animations —
// larger head, short bent limbs, thick rounded strokes — with a small accent
// icon in the corner to make each one recognizable at a glance even when a
// pose is reused across a couple of achievements.

const STROKE = 9;
const HEAD_R = 14;

function figure(limbPaths, headX, headY, extra = null) {
  return (
    <>
      <g stroke="#1B1B18" strokeWidth={STROKE} fill="none" strokeLinecap="round" strokeLinejoin="round">
        {limbPaths.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
      <circle cx={headX} cy={headY} r={HEAD_R} fill="#1B1B18" />
      {extra}
    </>
  );
}

const POSES = {
  // both arms up, big open wave — greeting/celebrating
  wave_hello: figure(['M0,-10 L-14,20', 'M0,-10 L16,18', 'M0,-40 L0,-10', 'M0,-34 L-20,-14', 'M0,-34 L22,-52'], 2, -56),
  // one arm punching the air, mid little hop
  fist_pump: figure(['M0,-10 L-16,18', 'M0,-10 L10,22', 'M0,-40 L2,-10', 'M2,-34 L-18,-18', 'M2,-36 L4,-64'], 4, -68),
  // jumping mid-air, arms and legs thrown out in a star
  star_jump: figure(['M0,-8 L-22,14', 'M0,-8 L22,14', 'M0,-38 L0,-8', 'M0,-34 L-24,-50', 'M0,-34 L24,-50'], 0, -56),
  // fists on hips, chest out, wide stance
  superhero: figure(['M0,-10 L-18,20', 'M0,-10 L18,20', 'M0,-40 L0,-10', 'M0,-30 L-16,-18', 'M0,-30 L16,-18'], 0, -56),
  // slumped, head resting to the side, one arm propping it up
  sleepy: figure(['M0,-14 L-14,16', 'M0,-14 L14,16', 'M0,-38 L0,-14', 'M0,-32 L-16,-16', 'M0,-32 L14,-46'], 16, -50),
  // both arms stretched overhead, head tilted back
  stretch: figure(['M0,-10 L-13,20', 'M0,-10 L13,20', 'M0,-40 L0,-10', 'M0,-36 L-22,-58', 'M0,-36 L22,-58'], 3, -58),
  // mid-flex, double bicep pose
  flex: figure(['M0,-10 L-14,20', 'M0,-10 L14,20', 'M0,-40 L0,-10', 'M0,-32 L-20,-22 L-14,-40', 'M0,-32 L20,-22 L14,-40'], 0, -56),
  // arms up holding a small trophy/cup overhead
  trophy: figure(['M0,-10 L-14,20', 'M0,-10 L14,20', 'M0,-40 L0,-10', 'M0,-34 L-16,-56', 'M0,-34 L16,-56'], 0, -56, (
    <rect x="-11" y="-90" width="22" height="13" rx="2" fill="#3DA35D" />
  )),
  // walking, looking down and forward — the first steps of something new
  first_steps: figure(['M0,-12 L-18,10 L-24,16', 'M0,-12 L16,18', 'M0,-38 L0,-12', 'M0,-30 L-16,-16', 'M0,-30 L14,-20'], -4, -50),
  // hand shielding eyes, scanning forward — checking progress on the horizon
  scout: figure(['M0,-10 L-14,20', 'M0,-10 L14,20', 'M0,-40 L0,-10', 'M0,-34 L-18,-16', 'M0,-34 L20,-46'], 0, -56),
  // jumping with pompoms raised
  cheer: figure(['M0,-8 L-16,18', 'M0,-8 L16,18', 'M0,-38 L0,-8', 'M0,-34 L-24,-54', 'M0,-34 L24,-54'], 0, -56, (
    <>
      <circle cx="-26" cy="-58" r="6" fill="#E8C468" />
      <circle cx="26" cy="-58" r="6" fill="#E8C468" />
    </>
  )),
  // one arm reaching up and out — mid high-five
  high_five: figure(['M0,-10 L-14,20', 'M0,-10 L14,20', 'M0,-40 L0,-10', 'M0,-34 L-18,-14', 'M0,-34 L26,-46'], 0, -56),
  // arms out straight to the sides, standing tall and steady
  balance_pose: figure(['M0,-10 L-12,20', 'M0,-10 L12,20', 'M0,-40 L0,-10', 'M0,-34 L-26,-30', 'M0,-34 L26,-30'], 0, -56),
  // bent forward at the waist in a theatrical bow, one arm sweeping across
  bow: figure(['M-8,-6 L-24,16', 'M-8,-6 L6,18', 'M-8,-26 L-8,-6', 'M-8,-20 L14,-24', 'M-8,-20 L-28,-8'], -18, -32),
  // mid-spin, arms trailing out from the motion
  spin: figure(['M0,-10 L-18,8', 'M0,-10 L16,20', 'M0,-40 L0,-10', 'M0,-32 L-26,-32', 'M0,-32 L26,-40'], 0, -56),
};

const POSE_BY_KEY = {
  // Consistency
  fresh_start: 'wave_hello',
  streak_starter: 'fist_pump',
  week_one: 'star_jump',
  iron_will: 'superhero',
  midnight_oil: 'sleepy',
  early_bird: 'stretch',
  weekend_warrior: 'flex', // mid-flex, viking hat accent — matches the spec's own example
  century_club: 'star_jump',
  welcome_back: 'high_five',
  // Progress
  first_steps: 'first_steps',
  halfway_there: 'scout',
  goal_getter: 'trophy',
  serial_achiever: 'cheer',
  milestone_mover: 'flex',
  balancing_act: 'balance_pose',
  full_circle: 'spin',
  // Social
  social_butterfly: 'wave_hello',
  cheerleader: 'cheer',
  team_player: 'high_five',
  crowd_favorite: 'bow',
};

// Small accent icon, always anchored to the same top-right corner of the
// badge circle — keeps every pose readable while still making each
// achievement distinguishable at a glance.
const ACCENTS = {
  fresh_start: <circle cx="30" cy="-76" r="5" fill="#3DA35D" />,
  streak_starter: <text x="22" y="-70" fontSize="18">🔥</text>,
  week_one: <text x="24" y="-72" fontSize="15" fontFamily="JetBrains Mono, monospace" fill="#2F5D8A">7</text>,
  iron_will: <rect x="20" y="-80" width="18" height="9" fill="none" stroke="#2F5D8A" strokeWidth="2" />,
  midnight_oil: <circle cx="30" cy="-78" r="7" fill="none" stroke="#2F5D8A" strokeWidth="2" />,
  early_bird: (
    <g stroke="#E8C468" strokeWidth="2">
      <circle cx="30" cy="-78" r="6" fill="none" />
      <line x1="30" y1="-88" x2="30" y2="-92" />
      <line x1="40" y1="-78" x2="44" y2="-78" />
    </g>
  ),
  weekend_warrior: (
    <path d="M18,-88 h16 l-2,10 h4 l-9,10 l-9,-10 h4 z" fill="#C1666B" stroke="#1B1B18" strokeWidth="1.5" />
  ),
  century_club: <text x="14" y="-70" fontSize="13" fontFamily="JetBrains Mono, monospace" fill="#2F5D8A">100</text>,
  welcome_back: <path d="M22,-72 a9,9 0 1 1 0.1,0" fill="none" stroke="#3DA35D" strokeWidth="2" />,
  first_steps: <path d="M20,-30 l6,-5 l6,5" fill="none" stroke="#3DA35D" strokeWidth="3" strokeLinecap="round" />,
  halfway_there: <text x="18" y="-70" fontSize="12" fontFamily="JetBrains Mono, monospace" fill="#2F5D8A">50%</text>,
  goal_getter: <circle cx="30" cy="-78" r="7" fill="none" stroke="#E8C468" strokeWidth="3" />,
  serial_achiever: <text x="20" y="-70" fontSize="14" fontFamily="JetBrains Mono, monospace" fill="#3DA35D">×5</text>,
  milestone_mover: <text x="8" y="-70" fontSize="11" fontFamily="JetBrains Mono, monospace" fill="#2F5D8A">+10lb</text>,
  balancing_act: <line x1="14" y1="-78" x2="40" y2="-78" stroke="#2F5D8A" strokeWidth="3" strokeLinecap="round" />,
  full_circle: <circle cx="30" cy="-78" r="9" fill="none" stroke="#3DA35D" strokeWidth="3" />,
  social_butterfly: <path d="M22,-78 q6,-9 12,0 q-6,6 -12,0 q-6,6 -12,0 q6,-9 12,0" fill="#E8C468" opacity="0.9" />,
  cheerleader: <text x="18" y="-70" fontSize="16">👏</text>,
  team_player: <text x="18" y="-70" fontSize="16">🤝</text>,
  crowd_favorite: <text x="16" y="-70" fontSize="13" fontFamily="JetBrains Mono, monospace" fill="#C1666B">25</text>,
};

export default function Badge({ achievementKey, locked = false, size = 88 }) {
  const pose = POSES[POSE_BY_KEY[achievementKey] || 'wave_hello'];
  const accent = ACCENTS[achievementKey];

  return (
    <svg
      viewBox="-48 -95 96 130"
      width={size}
      height={size}
      className={locked ? 'opacity-25 grayscale' : ''}
      role="img"
      aria-label={achievementKey.replace(/_/g, ' ')}
    >
      <circle cx="0" cy="-30" r="50" fill="none" stroke="#D9D2C0" strokeWidth="2" />
      {pose}
      {accent}
    </svg>
  );
}
