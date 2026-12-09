import type { MuscleId } from '../types/database';

interface MuscleDiagramProps {
  primaryMuscles: MuscleId[];
  secondaryMuscles: MuscleId[];
  className?: string;
}

const MUSCLE_LABELS: Record<MuscleId, string> = {
  chest: 'Ngực',
  front_delts: 'Vai trước',
  side_delts: 'Vai giữa',
  rear_delts: 'Vai sau',
  biceps: 'Tay trước',
  triceps: 'Tay sau',
  forearms: 'Cẳng tay',
  abs: 'Bụng',
  quads: 'Đùi trước',
  hamstrings: 'Đùi sau',
  glutes: 'Mông',
  calves: 'Bắp chuối',
  lats: 'Xô',
  upper_back: 'Lưng trên',
  lower_back: 'Lưng dưới',
};

export function MuscleDiagram({
  primaryMuscles,
  secondaryMuscles,
  className = '',
}: MuscleDiagramProps) {
  const getFill = (id: MuscleId) => {
    if (primaryMuscles.includes(id)) return '#ef4444'; // Red-500 primary
    if (secondaryMuscles.includes(id)) return '#38bdf8'; // Sky-400 secondary
    return '#27272a'; // Zinc-800 inactive
  };

  return (
    <div className={`flex flex-col items-center gap-3 ${className}`}>
      <div className="grid grid-cols-2 gap-4 w-full max-w-[260px]">
        {/* FRONT VIEW */}
        <div className="flex flex-col items-center">
          <span className="text-[10px] uppercase tracking-wider text-zinc-500 mb-1">
            Mặt trước
          </span>
          <svg viewBox="0 0 120 220" className="w-full h-44">
            {/* Head */}
            <circle cx="60" cy="20" r="12" fill="#3f3f46" />
            {/* Neck */}
            <rect x="55" y="32" width="10" height="8" rx="3" fill="#3f3f46" />
            {/* Torso base */}
            <path d="M36 42 L84 42 L78 108 L42 108 Z" fill="#18181b" stroke="#3f3f46" strokeWidth="1.5" />
            {/* Chest */}
            <path d="M40 45 L59 45 L59 68 L42 66 Z" rx="3" fill={getFill('chest')} />
            <path d="M61 45 L80 45 L78 66 L61 68 Z" rx="3" fill={getFill('chest')} />
            {/* Front Delts */}
            <ellipse cx="34" cy="49" rx="7" ry="9" fill={getFill('front_delts')} />
            <ellipse cx="86" cy="49" rx="7" ry="9" fill={getFill('front_delts')} />
            {/* Side Delts */}
            <path d="M27 46 Q24 54 28 60 L33 56 L32 45 Z" fill={getFill('side_delts')} />
            <path d="M93 46 Q96 54 92 60 L87 56 L88 45 Z" fill={getFill('side_delts')} />
            {/* Biceps */}
            <rect x="24" y="61" width="9" height="22" rx="4" fill={getFill('biceps')} />
            <rect x="87" y="61" width="9" height="22" rx="4" fill={getFill('biceps')} />
            {/* Forearms */}
            <rect x="22" y="85" width="8" height="24" rx="3.5" fill={getFill('forearms')} />
            <rect x="90" y="85" width="8" height="24" rx="3.5" fill={getFill('forearms')} />
            {/* Abs */}
            <rect x="49" y="71" width="10" height="10" rx="2" fill={getFill('abs')} />
            <rect x="61" y="71" width="10" height="10" rx="2" fill={getFill('abs')} />
            <rect x="49" y="83" width="10" height="10" rx="2" fill={getFill('abs')} />
            <rect x="61" y="83" width="10" height="10" rx="2" fill={getFill('abs')} />
            <rect x="50" y="95" width="9" height="10" rx="2" fill={getFill('abs')} />
            <rect x="61" y="95" width="9" height="10" rx="2" fill={getFill('abs')} />
            {/* Quads */}
            <path d="M41 112 L58 112 L55 158 L42 158 Z" fill={getFill('quads')} />
            <path d="M62 112 L79 112 L78 158 L65 158 Z" fill={getFill('quads')} />
            {/* Lower legs */}
            <rect x="44" y="162" width="10" height="40" rx="4" fill={getFill('calves')} />
            <rect x="66" y="162" width="10" height="40" rx="4" fill={getFill('calves')} />
          </svg>
        </div>

        {/* BACK VIEW */}
        <div className="flex flex-col items-center">
          <span className="text-[10px] uppercase tracking-wider text-zinc-500 mb-1">
            Mặt sau
          </span>
          <svg viewBox="0 0 120 220" className="w-full h-44">
            {/* Head */}
            <circle cx="60" cy="20" r="12" fill="#3f3f46" />
            {/* Neck */}
            <rect x="55" y="32" width="10" height="8" rx="3" fill="#3f3f46" />
            {/* Torso base */}
            <path d="M36 42 L84 42 L78 108 L42 108 Z" fill="#18181b" stroke="#3f3f46" strokeWidth="1.5" />
            {/* Upper Back / Traps */}
            <path d="M46 39 L74 39 L68 62 L52 62 Z" fill={getFill('upper_back')} />
            {/* Rear Delts */}
            <ellipse cx="34" cy="49" rx="7" ry="9" fill={getFill('rear_delts')} />
            <ellipse cx="86" cy="49" rx="7" ry="9" fill={getFill('rear_delts')} />
            {/* Lats */}
            <path d="M38 56 L51 62 L49 88 L41 80 Z" fill={getFill('lats')} />
            <path d="M82 56 L69 62 L71 88 L79 80 Z" fill={getFill('lats')} />
            {/* Lower Back */}
            <rect x="50" y="74" width="20" height="24" rx="4" fill={getFill('lower_back')} />
            {/* Triceps */}
            <rect x="24" y="61" width="9" height="22" rx="4" fill={getFill('triceps')} />
            <rect x="87" y="61" width="9" height="22" rx="4" fill={getFill('triceps')} />
            {/* Forearms */}
            <rect x="22" y="85" width="8" height="24" rx="3.5" fill={getFill('forearms')} />
            <rect x="90" y="85" width="8" height="24" rx="3.5" fill={getFill('forearms')} />
            {/* Glutes */}
            <ellipse cx="50" cy="112" rx="9" ry="10" fill={getFill('glutes')} />
            <ellipse cx="70" cy="112" rx="9" ry="10" fill={getFill('glutes')} />
            {/* Hamstrings */}
            <path d="M42 124 L57 124 L55 158 L43 158 Z" fill={getFill('hamstrings')} />
            <path d="M63 124 L78 124 L77 158 L65 158 Z" fill={getFill('hamstrings')} />
            {/* Calves */}
            <ellipse cx="49" cy="176" rx="6" ry="14" fill={getFill('calves')} />
            <ellipse cx="71" cy="176" rx="6" ry="14" fill={getFill('calves')} />
          </svg>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap justify-center gap-2 text-xs">
        {primaryMuscles.map((m) => (
          <span
            key={m}
            className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-red-500/15 text-red-400 border border-red-500/30"
          >
            <span className="w-2 h-2 rounded-full bg-red-500" />
            {MUSCLE_LABELS[m]}
          </span>
        ))}
        {secondaryMuscles.map((m) => (
          <span
            key={m}
            className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-sky-400/15 text-sky-300 border border-sky-400/30"
          >
            <span className="w-2 h-2 rounded-full bg-sky-400" />
            {MUSCLE_LABELS[m]}
          </span>
        ))}
      </div>
    </div>
  );
}
