import { useState } from 'react';
import { useTutorial } from '../../contexts/TutorialContext';

function IconTrack() {
  return (
    <svg viewBox="0 0 64 64" className="w-14 h-14" fill="none" stroke="#2F5D8A" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8,48 L20,32 L32,40 L56,12" />
      <path d="M42,12 L56,12 L56,26" />
    </svg>
  );
}

function IconGoal() {
  return (
    <svg viewBox="0 0 64 64" className="w-14 h-14" fill="none" stroke="#3DA35D" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16,56 L16,10" />
      <path d="M16,12 L48,20 L16,28" fill="#3DA35D" opacity="0.25" />
      <circle cx="16" cy="56" r="4" fill="#3DA35D" stroke="none" />
    </svg>
  );
}

function IconAchievements() {
  return (
    <svg viewBox="0 0 64 64" className="w-14 h-14" fill="none" stroke="#E8C468" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20,10 h24 v14 a12,12 0 0 1 -24,0 z" />
      <path d="M20,14 h-8 a10,10 0 0 0 10,14" />
      <path d="M44,14 h8 a10,10 0 0 1 -10,14" />
      <path d="M32,36 L32,46 M24,54 h16 l-3,-8 h-10 z" />
    </svg>
  );
}

function IconWave() {
  return (
    <svg viewBox="0 0 64 64" className="w-14 h-14" fill="none" stroke="#2F5D8A" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="32" cy="16" r="8" fill="#2F5D8A" stroke="none" />
      <path d="M32,26 L32,44 M32,32 L14,20 M32,38 L18,54 M32,38 L46,54" />
    </svg>
  );
}

const STEPS = [
  {
    icon: IconWave,
    title: 'Welcome to Steady',
    body: "A quick, no-shame way to track your weight, set a goal, and watch progress come to life. This'll only take a few clicks.",
  },
  {
    icon: IconTrack,
    title: 'Log a weigh-in',
    body: "Log your weight from the Dashboard any time. We automatically compute your 7-day average behind the scenes — that's what your goal progress is based on, not any single day.",
  },
  {
    icon: IconGoal,
    title: 'Set a goal, watch it build',
    body: 'Choose to lose, gain, or maintain. Your progress plays out as a little animated scene — mining, building, or balancing on a tightrope — right on your Dashboard.',
  },
  {
    icon: IconAchievements,
    title: 'Achievements & friends',
    body: 'Unlock badges as you go, and add friends to see their progress and send a quick cheer. You can revisit this walkthrough any time from the ? icon in the top bar.',
  },
];

export default function TutorialModal() {
  const { isOpen, close } = useTutorial();
  const [step, setStep] = useState(0);

  if (!isOpen) return null;

  const isLast = step === STEPS.length - 1;
  const current = STEPS[step];
  const Icon = current.icon;

  const handleClose = () => {
    close();
    setStep(0);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 px-4" role="dialog" aria-modal="true">
      <div className="site-card w-full max-w-sm bg-paper space-y-5">
        <div className="flex justify-center">
          <Icon />
        </div>

        <div className="text-center space-y-2">
          <h2 className="font-display text-2xl text-blueprint-dark">{current.title}</h2>
          <p className="text-sm text-ink/85">{current.body}</p>
        </div>

        <div className="flex justify-center gap-1.5">
          {STEPS.map((_, i) => (
            <span key={i} className={`h-1.5 w-1.5 rounded-full ${i === step ? 'bg-blueprint' : 'bg-line'}`} />
          ))}
        </div>

        <div className="flex items-center justify-between pt-1">
          <button className="text-sm text-ink/70 font-semibold" onClick={handleClose}>
            Skip
          </button>
          <div className="flex gap-2">
            {step > 0 && (
              <button className="btn-secondary py-1.5 px-4 text-sm" onClick={() => setStep((s) => s - 1)}>
                Back
              </button>
            )}
            {isLast ? (
              <button className="btn-primary py-1.5 px-4 text-sm" onClick={handleClose}>
                Get started
              </button>
            ) : (
              <button className="btn-primary py-1.5 px-4 text-sm" onClick={() => setStep((s) => s + 1)}>
                Next
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
