import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';

const MAX_BYTES = 10 * 1024 * 1024;
const MAX_VOICES = 3;

export async function POST(req: NextRequest) {
  try {
    // 1. Authentication
    const token = req.headers
      .get('authorization')
      ?.replace(/^Bearer\s+/i, '');

    if (!token) {
      return NextResponse.json(
        { error: 'Login required' },
        { status: 401 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseKey) {
      return NextResponse.json(
        { error: 'Supabase configuration missing.' },
        { status: 503 }
      );
    }

    const sb = createClient(
      supabaseUrl,
      supabaseKey,
      {
        global: {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      }
    );

    const {
      data: { user },
      error: authError
    } = await sb.auth.getUser(token);

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Invalid session' },
        { status: 401 }
      );
    }

    // 2. ElevenLabs API Key
    const apiKey = process.env.ELEVENLABS_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: 'ELEVENLABS_API_KEY missing.' },
        { status: 503 }
      );
    }

    // 3. Audio Form Data
    const form = await req.formData();

    const audio = form.get('audio');
    const name = String(
      form.get('name') || 'My Voice'
    ).slice(0, 60);

    // 4. Consent Check
    if (form.get('consent') !== 'true') {
      return NextResponse.json(
        { error: 'Voice ownership consent zaroori hai.' },
        { status: 400 }
      );
    }

    // 5. Audio Validation
    if (!(audio instanceof File) || !audio.type.startsWith('audio/')) {
      return NextResponse.json(
        { error: 'Valid audio file chahiye.' },
        { status: 400 }
      );
    }

    if (audio.size === 0 || audio.size > MAX_BYTES) {
      return NextResponse.json(
        { error: 'Audio 10 MB se chhota aur empty nahi hona chahiye.' },
        { status: 400 }
      );
    }

    // 6. Per-user Voice Limit
    const { count, error: countError } = await sb
      .from('voices')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id);

    if (countError) {
      console.error('Voice Count Error:', countError);

      return NextResponse.json(
        { error: 'Voice limit check failed.' },
        { status: 500 }
      );
    }

    if ((count ?? 0) >= MAX_VOICES) {
      return NextResponse.json(
        { error: `Max ${MAX_VOICES} voices allowed.` },
        { status: 429 }
      );
    }

    // 7. Prepare ElevenLabs Request
    const fd = new FormData();

    fd.append('name', name);
    fd.append('files', audio, audio.name || 'sample.mp3');

    // 8. Create Voice
    const api = await fetch(
      'https://api.elevenlabs.io/v1/voices/add',
      {
        method: 'POST',
        headers: {
          'xi-api-key': apiKey
        },
        body: fd
      }
    );

    if (!api.ok) {
      const errorText = await api.text();

      console.error(
        'ElevenLabs Clone Error:',
        api.status,
        errorText
      );

      return NextResponse.json(
        {
          error: `ElevenLabs Error (${api.status}): ${errorText.slice(0, 1000)}`
        },
        { status: api.status }
      );
    }

    const result = await api.json();

    if (!result.voice_id) {
      return NextResponse.json(
        { error: 'Voice ID missing from provider response.' },
        { status: 502 }
      );
    }

    // 9. Save Voice in Supabase
    const { error: dbError } = await sb
      .from('voices')
      .insert({
        user_id: user.id,
        name,
        voice_id: result.voice_id
      });

    if (dbError) {
      console.error('Supabase Voice Save Error:', dbError);

      // Delete provider voice if database save fails
      await fetch(
        `https://api.elevenlabs.io/v1/voices/${result.voice_id}`,
        {
          method: 'DELETE',
          headers: {
            'xi-api-key': apiKey
          }
        }
      );

      return NextResponse.json(
        { error: 'Voice save nahi ho saki.' },
        { status: 500 }
      );
    }

    // 10. Success Response
    return NextResponse.json({
      success: true,
      message: 'Voice successfully created!',
      voice_id: result.voice_id
    });

  } catch (error: unknown) {
    console.error('Clone API Error:', error);

    const message =
      error instanceof Error
        ? error.message
        : 'Unexpected error';

    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
