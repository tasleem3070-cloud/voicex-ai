'use client';
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

const PRESETS = [
  { id: 'nPczCjzI2devNBz1zQrb', name: 'Brian (male, deep)' },
  { id: 'onwK4e9ZLuTAKqWW03F9', name: 'Daniel (male, calm)' },
  { id: 'JBFqnCBsd6RMkjVDRZzb', name: 'George (male, warm)' },
  { id: 'CwhRBWXzGAHq8TQ4Fs17', name: 'Roger (male, casual)' },
  { id: 'IKne3meq5aSn9XLyUdCD', name: 'Charlie (male, energetic)' },
  { id: 'TX3LPaxmHKxFdv7VOQHJ', name: 'Liam (male, young)' },
  { id: 'N2lVS1w4EtoT3dr4eOWO', name: 'Callum (male, intense)' },
  { id: 'iP95p4xoKVk53GoZ742B', name: 'Chris (male, friendly)' },
  { id: 'EXAVITQu4vr4xnSDxMaL', name: 'Sarah (female, soft)' },
  { id: 'cgSgspJ2msm6clMCkdW9', name: 'Jessica (female, expressive)' },
  { id: 'FGY2WhTYpPnrIDTdsKH5', name: 'Laura (female, upbeat)' },
  { id: 'XB0fDUnXU5powFXDhCwa', name: 'Charlotte (female, calm)' },
  { id: 'Xb7hH8MSUJpSbSDYk0k2', name: 'Alice (female, clear)' },
  { id: 'pFZP5JQG7iQjIQuC4Bku', name: 'Lily (female, warm)' },
];

export default function Home() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [user, setUser] = useState<any>(null);
  const [msg, setMsg] = useState('');
  const [name, setName] = useState('My Voice');
  const [file, setFile] = useState<File | null>(null);
  const [consent, setConsent] = useState(false);
  const [voiceId, setVoiceId] = useState(PRESETS[0].id);
  const [text, setText] = useState('Hello friends! Aaj hum apni success ki taraf ek naya step lenge.');
  const [audio, setAudio] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (session && window.location.hash.includes('access_token')) {
        window.history.replaceState(null, '', window.location.pathname);
      }
    });

    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (session && window.location.hash.includes('access_token')) {
        window.history.replaceState(null, '', window.location.pathname);
      }
    });

    return () => data.subscription.unsubscribe();
  }, []);

  async function auth(mode: 'signup' | 'login') {
    setMsg('Please wait...');
    const r = mode === 'signup'
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password });
    if (r.error) { setMsg(r.error.message); return; }
    if (r.data.session) setUser(r.data.session.user);
    setMsg(mode === 'signup' && !r.data.session
      ? 'Check your email to confirm your account.'
      : 'Logged in.');
  }

  async function loginWithGoogle() {
    setMsg('Redirecting to Google...');
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    });
    if (error) setMsg(error.message);
  }

  async function getToken() {
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token || '';
  }

  async function clone() {
    if (!file || !consent) { setMsg('Audio file aur voice ownership consent zaroori hai.'); return; }
    setBusy(true); setMsg('Creating your voice clone...');
    try {
      const fd = new FormData();
      fd.append('audio', file);
      fd.append('name', name);
      fd.append('consent', 'true');
      const r = await fetch('/api/clone', {
        method: 'POST',
        headers: { Authorization: `Bearer ${await getToken()}` },
        body: fd,
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || 'Clone failed');
      setVoiceId(j.voice_id);
      setMsg('Voice clone ban gaya! Neeche dropdown me "My cloned voice" chuna hua hai.');
    } catch (e: any) { setMsg(e.message); } finally { setBusy(false); }
  }

  async function generate() {
    if (!voiceId || !text.trim()) { setMsg('Awaaz aur text enter karein.'); return; }
    setBusy(true); setMsg('Generating audio...');
    try {
      const r = await fetch('/api/speech', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await getToken()}` },
        body: JSON.stringify({ voiceId, text }),
      });
      if (!r.ok) { const j = await r.json(); throw new Error(j.error || 'Generation failed'); }
      const blob = await r.blob();
      setAudio(URL.createObjectURL(blob));
      setMsg('Audio ready!');
    } catch (e: any) { setMsg(e.message); } finally { setBusy(false); }
  }

  const isPreset = PRESETS.some(p => p.id === voiceId);

  return (
    <main>
      <header><div className="brand">🎙️ VoiceX <b>AI</b></div><span>Multilingual voice studio</span></header>
      <section className="hero">
        <p className="tag">CREATE • SPEAK • SHARE</p>
        <h1>Your voice.<br /><em>Your words.</em></h1>
        <p>Text likhein aur natural AI audio generate karein.</p>
      </section>

      {!user ? (
        <section className="card">
          <h2>Login / Create account</h2>
          <input placeholder="Email address" value={email} onChange={e => setEmail(e.target.value)} />
          <input placeholder="Password (min 6 characters)" type="password" value={password} onChange={e => setPassword(e.target.value)} />
          <div className="row">
            <button onClick={() => auth('login')}>Login</button>
            <button className="secondary" onClick={() => auth('signup')}>Sign up</button>
          </div>
          <button
            onClick={loginWithGoogle}
            style={{ width: '100%', marginTop: '12px', background: '#fff', color: '#000', fontWeight: '600' }}
          >
            Continue with Google
          </button>
          <small>Supabase setup required. Email confirmation may be enabled.</small>
        </section>
      ) : (
        <>
          <section className="card">
            <div className="row between">
              <h2>1. Generate speech</h2>
              <button className="secondary small" onClick={async () => { await supabase.auth.signOut(); setUser(null); }}>Log out</button>
            </div>
            <select value={voiceId} onChange={e => setVoiceId(e.target.value)}>
              {PRESETS.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              {!isPreset && <option value={voiceId}>My cloned voice</option>}
            </select>
            <textarea value={text} onChange={e => setText(e.target.value)} rows={5} placeholder="Apna text yahan likhein... Hinglish aur mixed language bhi try karein." />
            <button disabled={busy} onClick={generate}>Generate MP3</button>
            {audio && (
              <div className="audio">
                <audio controls src={audio} />
                <a download="voicex-audio.mp3" href={audio}>Download MP3 ↓</a>
              </div>
            )}
          </section>

          <section className="card">
            <h2>2. Clone your voice (paid plan chahiye)</h2>
            <small>Voice cloning ke liye ElevenLabs ka paid plan zaroori hai. Free plan par ye error dega.</small>
            <input value={name} onChange={e => setName(e.target.value)} placeholder="Voice name" />
            <input type="file" accept="audio/*" onChange={e => setFile(e.target.files?.[0] || null)} />
            <label className="check">
              <input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} />
              I confirm this is my voice or I have explicit permission to clone it.
            </label>
            <button disabled={busy} onClick={clone}>Create voice clone</button>
          </section>
        </>
      )}

      <section className="card features">
        <h2>Studio tools</h2>
        <div className="grid">
          <div>🌍<b>Many languages</b><small>Model-supported languages</small></div>
          <div>🎚️<b>Voice styles</b><small>Deep / motivational options can be added</small></div>
          <div>🎵<b>Background music</b><small>Mixing module planned for next build</small></div>
          <div>👥<b>Voice library</b><small>Public sharing only with owner permission</small></div>
        </div>
      </section>

      <footer>
        {msg || 'VoiceX AI • Secure voice creation'}<br />
        <small>Voice cloning is restricted to your own voice or voices you are authorized to use.</small>
      </footer>
    </main>
  );
}
