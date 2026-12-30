// Supabase Edge Function: send-space-push
// Deploy with: supabase functions deploy send-space-push
// Verifies caller JWT and space membership before sending Expo push notifications.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

Deno.serve(async (req) => {
  try {
    const authHeader = req.headers.get('Authorization') || '';
    const jwt = authHeader.replace(/^Bearer\s+/i, '').trim();
    if (!jwt) {
      return new Response(JSON.stringify({ error: 'Missing Authorization token' }), { status: 401 });
    }

    const { spaceId, title, body } = await req.json();
    if (!spaceId || !title) {
      return new Response(JSON.stringify({ error: 'spaceId and title required' }), { status: 400 });
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(jwt);

    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Invalid or expired token' }), { status: 401 });
    }

    // Verify caller is a member of the target space
    const { data: membership } = await supabase
      .from('space_members')
      .select('user_id')
      .eq('space_id', spaceId)
      .eq('user_id', user.id)
      .maybeSingle();

    if (!membership) {
      return new Response(JSON.stringify({ error: 'Forbidden: not a space member' }), { status: 403 });
    }

    const { data: members } = await supabase
      .from('space_members')
      .select('user:users(id, expo_push_token)')
      .eq('space_id', spaceId);

    const tokens = (members || [])
      .map((m: any) => m.user)
      .filter((u: any) => u?.expo_push_token && u.id !== user.id)
      .map((u: any) => u.expo_push_token);

    if (tokens.length === 0) {
      return new Response(JSON.stringify({ sent: 0 }), { status: 200 });
    }

    const messages = tokens.map((to: string) => ({
      to,
      sound: 'default',
      title,
      body: body || '',
      data: { spaceId },
    }));

    const res = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(messages),
    });

    const result = await res.json();
    return new Response(JSON.stringify({ sent: tokens.length, result }), { status: 200 });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err?.message ?? 'Unknown error' }), { status: 500 });
  }
});
