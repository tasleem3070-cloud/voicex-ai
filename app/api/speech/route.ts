import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';

// ElevenLabs ki readymade (premade) awaazein, free plan me chalti hain
const PRESET_VOICES = new Set([
  'CwhRBWXzGAHq8TQ4Fs17', // Roger
  'EXAVITQu4vr4xnSDxMaL', // Sarah
  'FGY2WhTYpPnrIDTdsKH5', // Laura
  'IKne3meq5aSn9XLyUdCD', // Charlie
  'JBFqnCBsd6RMkjVDRZzb', // George
  'N2lVS1w4EtoT3dr4eOWO', // Callum
  'TX3LPaxmHKxFdv7VOQHJ', // Liam
  'XB0fDUnXU5powFXDhCwa', // Charlotte
  'Xb7hH8MSUJpSbSDYk0k2', // Alice
  'cgSgspJ2msm6clMCkdW9', // Jessica
  'iP95p4xoKVk53GoZ742B', // Chris
  'nPczCjzI2devNBz1zQrb', // Brian
  'onwK4e9ZLuTAKqWW03F9', // Daniel
  'pFZP5JQG7iQjIQuC4Bku', // Lily
]);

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

    const body = await req.json();
    const voiceId = String(body.voiceId || '');
    const text = String(body.text || '');
    if (!voiceId || !text.trim() || text.length > 2000) {
      return NextResponse.json({ error: 'Voice ID and text (max 2000 characters) are required.' }, { status: 400 });
    }

    // Readymade voice ho to seedha chalao, warna check karo ki voice user ki apni hai
    if (!PRESET_VOICES.has(voiceId)) {
      const { data: owned } = await sb.from('voices').select('voice_id').eq('voice_id', voiceId).maybeSingle();
      if (!owned) return NextResponse.json({ error: 'Ye voice aapki nahi hai.' }, { status: 403 });
    }

    const api = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`,
      {
        method: 'POST',
        headers: { 'xi-api-key': apiKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, model_id: 'eleven_multilingual_v2' }),
      }
    );
    if (!api.ok) {
      const t = await api.text();
      return NextResponse.json({ error: `Voice provider error: ${t.slice(0, 300)}` }, { status: api.status });
    }
    return new NextResponse(await api.arrayBuffer(), {
      headers: {
        'Content-Type': 'audio/mpeg',
        'Content-Disposition': 'attachment; filename="voicex-audio.mp3"',
        'Cache-Control': 'no-store',
      },
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Unexpected error' }, { status: 500 });
  }
}
