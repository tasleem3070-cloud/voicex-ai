import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';

const MAX_BYTES = 10 * 1024 * 1024;
const MAX_VOICES = 3;

export async function POST(req: NextRequest) {
  try {
    const token = req.headers.get('authorization')?.replace(/^Bearer\s+/, '');
    if (!token) return NextResponse.json({ error: 'Login required' }, { status: 401 });

    const sb = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { global: { headers: { Authorization: `Bearer ${token}` } } }
    );
    const { data: { user }, error } = await sb.auth.getUser(token);
    if (error || !user) return NextResponse.json({ error: 'Invalid session' }, { status: 401 });

    const apiKey = process.env.ELEVENLABS_API_KEY;
    if (!apiKey) return NextResponse.json({ error: 'Server owner must configure ELEVENLABS_API_KEY.' }, { status: 503 });

    const form = await req.formData();
    const audio = form.get('audio');
    const name = String(form.get('name') || 'My Voice').slice(0, 60);

    if (form.get('consent') !== 'true') {
      return NextResponse.json({ error: 'Voice ownership consent zaroori hai.' }, { status: 400 });
    }
    if (!(audio instanceof File) || !audio.type.startsWith('audio/')) {
      return NextResponse.json({ error: 'Valid audio file chahiye.' }, { status: 400 });
    }
    if (audio.size > MAX_BYTES) {
      return NextResponse.json({ error: 'Audio 10 MB se chhota hona chahiye.' }, { status: 400 });
    }

    const { count, error: countError } = await sb
  .from('voices')
  .select('id', { count: 'exact', head: true })
  .eq('user_id', user.id);

if (countError) {
  return NextResponse.json({ error: 'Voice limit check failed.' }, { status: 500 });
}

if ((count ?? 0) >= MAX_VOICES) {
  return NextResponse.json({ error: `Max ${MAX_VOICES} voices allowed.` }, { status: 429 });
}
    if ((count ?? 0) >= MAX_VOICES) {
      return NextResponse.json({ error: `Max ${MAX_VOICES} voices allowed.` }, { status: 429 });
    }

    const fd = new FormData();
    fd.append('name', name);
    fd.append('files', audio, audio.name || 'sample.mp3');

    const api = await fetch('https://api.elevenlabs.io/v1/voices/add', {
      method: 'POST',
      headers: { 'xi-api-key': apiKey },
      body: fd,
    });
    if (!api.ok) {
      const t = await api.text();
      return NextResponse.json({ error: `Voice provider error: ${t.slice(0, 300)}` }, { status: api.status });
    }
    const j = await api.json();

    const { error: dbErr } = await sb.from('voices').insert({ user_id: user.id, name, voice_id: j.voice_id });
    if (dbErr) {
      await fetch(`https://api.elevenlabs.io/v1/voices/${j.voice_id}`, {
        method: 'DELETE',
        headers: { 'xi-api-key': apiKey },
      });
      return NextResponse.json({ error: 'Voice save nahi ho saki.' }, { status: 500 });
    }

    return NextResponse.json({ voice_id: j.voice_id });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Unexpected error' }, { status: 500 });
  }
}
