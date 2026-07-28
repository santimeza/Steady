import Badge from '../StickFigures/Badge';

export default function BadgeDetailModal({ achievementKey, name, description, unlocked, count, onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 px-4" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="site-card w-full max-w-xs text-center space-y-3 bg-paper" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-center">
          <Badge achievementKey={achievementKey} locked={!unlocked} size={110} />
        </div>
        <h3 className="font-display text-2xl text-blueprint-dark">{name}</h3>
        <p className="text-sm text-ink/85">{description}</p>
        {unlocked && count > 1 && <p className="font-mono text-xs text-blueprint-dark">Unlocked ×{count}</p>}
        {!unlocked && <p className="font-mono text-xs uppercase tracking-wide text-ink/65">Not yet unlocked</p>}
        <button className="btn-secondary text-sm py-1.5 px-4" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
}
