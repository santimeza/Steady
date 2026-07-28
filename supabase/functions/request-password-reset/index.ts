// Supabase Edge Function: request-password-reset
//
// Login is by username, so we can't use Supabase's built-in
// resetPasswordForEmail (it looks up auth.users by the email column, which
// here holds a synthetic placeholder, not anything the user sees).
//
// Flow:
//   1. Look up the profile by username -> recovery_email (if any).
//   2. If no recovery_email was set at signup, do nothing (silently) —
//      the frontend always shows the same generic confirmation message,
//      so this endpoint can't be used to check which usernames exist.
//   3. Otherwise, use the service-role client to generate a genuine
//      Supabase recovery link for that user's (synthetic) auth email,
//      then email that link to their real recovery address.
//
// Requires these secrets set on the Supabase project (not committed):
//   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY  (Supabase provides these automatically)
//   RESEND_API_KEY, RESEND_FROM_ADDRESS       (or swap in your own email provider below)

 import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const USERNAME_AUTH_DOMAIN = 'users.steady.internal';

// Browsers send an automatic OPTIONS "preflight" request before the real
// POST, with no body at all. Without explicit CORS handling, that request
// hits this same handler and crashes trying to parse an empty body as
// JSON — which silently breaks every call from the frontend.
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { username, redirectTo } = await req.json();
    if (!username) {
      return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const admin = createClient(
      Deno.env.get('SUPABASE_URL'),
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    );

    const { data: profile } = await admin
      .from('profiles')
      .select('id, recovery_email, username')
      .ilike('username', username)
      .maybeSingle();

    if (!profile?.recovery_email) {
      // No account, or no recovery email on file — respond identically either way.
      return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const authEmail = `${profile.username.toLowerCase()}@${USERNAME_AUTH_DOMAIN}`;

    const { data: linkData, error: linkError } = await admin.auth.admin.generateLink({
      type: 'recovery',
      email: authEmail,
      options: { redirectTo },
    });

    if (linkError) throw linkError;

    const resendKey = Deno.env.get('RESEND_API_KEY');
    const fromAddress = Deno.env.get('RESEND_FROM_ADDRESS');

    if (resendKey && fromAddress) {
      const resendRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromAddress,
          to: profile.recovery_email,
          subject: 'Reset your Steady password',
          html: `<p>Someone (hopefully you) asked to reset the password for the Steady account <strong>${profile.username}</strong>.</p>
                 <p><a href="${linkData.properties.action_link}">Click here to set a new password</a>. If you didn't request this, you can ignore this email.</p>`,
        }),
      });
      // Log Resend's own response so failures (bad key, unverified domain,
      // sandbox recipient restriction, etc.) show up in the function logs
      // instead of failing silently.
      if (!resendRes.ok) {
        console.error('Resend API error:', resendRes.status, await resendRes.text());
      } else {
        console.log('Resend accepted the email for', profile.recovery_email);
      }
    } else {
      // No email provider configured yet — log it so local/dev testing still
      // works. Wire up RESEND_API_KEY + RESEND_FROM_ADDRESS (or swap this
      // block for your own provider) before shipping to real users.
      console.log('Password reset link (no email provider configured):', linkData.properties.action_link);
    }

    return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  } catch (err) {
    console.error(err);
    // Still return a generic ok to the client — details stay server-side.
    return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  }
});