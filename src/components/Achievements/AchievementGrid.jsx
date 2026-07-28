import { useState } from 'react';
import Badge from '../StickFigures/Badge';
import BadgeDetailModal from './BadgeDetailModal';

const CATEGORY_LABELS = {
  consistency: 'Consistency',
  progress: 'Progress',
  social: 'Social',
};

export default function AchievementGrid({ definitions, unlockedByKey }) {
  const [selected, setSelected] = useState(null);

  const byCategory = definitions.reduce((acc, def) => {
    (acc[def.category] ||= []).push(def);
    return acc;
  }, {});

  return (
    <div className="space-y-8">
      {Object.entries(byCategory).map(([category, defs]) => (
        <div key={category}>
          <p className="eyebrow mb-3">{CATEGORY_LABELS[category]}</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {defs.map((def) => {
              const unlocked = unlockedByKey.get(def.key);
              return (
                <button
                  key={def.key}
                  onClick={() => setSelected(def)}
                  className="site-card flex flex-col items-center text-center gap-2 py-4 hover:border-blueprint transition-colors cursor-pointer"
                >
                  <Badge achievementKey={def.key} locked={!unlocked} />
                  <p className="font-semibold text-sm">{def.name}</p>
                  <p className="text-xs text-ink/70">{def.description}</p>
                  {def.repeatable && unlocked?.count > 1 && (
                    <span className="font-mono text-xs text-blueprint-dark">×{unlocked.count}</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ))}

      {selected && (
        <BadgeDetailModal
          achievementKey={selected.key}
          name={selected.name}
          description={selected.description}
          unlocked={!!unlockedByKey.get(selected.key)}
          count={unlockedByKey.get(selected.key)?.count}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}
