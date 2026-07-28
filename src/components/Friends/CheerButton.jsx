import { useState } from 'react';
import { supabase } from '../../supabaseClient';

export default function CheerButton({ toUserId, onCheered }) {
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const cheer = async () => {
    if (sent || busy) return;
    setBusy(true);
    const { data: userData } = await supabase.auth.getUser();
    const { error } = await supabase.from('cheers').insert({ from_user_id: userData.user.id, to_user_id: toUserId });
    setBusy(false);
    if (!error) {
      setSent(true);
      onCheered?.();
    }
  };

  return (
    <button
      className={`text-xl leading-none transition-transform ${sent ? 'grayscale opacity-60' : 'hover:scale-125'}`}
      onClick={cheer}
      disabled={sent || busy}
      title={sent ? 'Cheer sent' : 'Send a cheer'}
      aria-label="Send a cheer"
    >
      👏
    </button>
  );
}
