'use client';
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

export default function Home() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [user, setUser] = useState<any>(null);
  const [msg, setMsg] = useState('');
  const [name, setName] = useState('My Voice');
  const [file, setFile] = useState<File | null>(null);
  const [consent, setConsent] = useState(false);
  const [voiceId, setVoiceId] = useState('');
  const [text, setText] = useState('Hello friends! Aaj hum apni success ki taraf ek naya step lenge.');
  const [lang, setLang] = useState('auto');
  const [audio, setAudio] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    // 1. Page load hote hi current session check karein
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (session && window.location.hash.includes('access_token')) {
        window.history.replaceState(null, '', window.location.pathname);
      }
    });

    // 2. Google login complete hone par user ko immediately set karein
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (session && window.location.hash.includes('access_token')) {
        window.history.replaceState(null, '', window.location.pathname);
      }
    });

    return () => data.subscription.unsubscribe();
  }, []);

  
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

  // Google Login Function Added Here
  async function loginWithGoogle() {
    setMsg('Redirecting to Google...');
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin,
      },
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
      setMsg(`Voice created: ${j.voice_id}. Save this ID.`);
    } catch (e: any) { setMsg(e.message); } finally { setBusy(false); }
  }

  async function generate() {
    if (!voiceId || !text.trim()) { setMsg('Voice ID aur text enter karein.'); return; }
    setBusy(true); setMsg('Generating audio...');
    try {
      const r = await fetch('/api/speech', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await getToken()}` },
        body: JSON.stringify({ voiceId, text, language: lang }),
      });
      if (!r.ok) { const j = await r.json(); throw new Error(j.error || 'Generation failed'); }
      const blob = await r.blob();
      setAudio(URL.createObjectURL(blob));
      setMsg('Audio ready!');
    } catch (e: any) { setMsg(e.message); } finally { setBusy(false); }
  }

  return (
    <main>
      <header><div className="brand">🎙️ VoiceX <b>AI</b></div><span>Multilingual voice studio</span></header>
      <section className="hero">
        <p className="tag">CREATE • SPEAK • SHARE</p>
        <h1>Your voice.<br /><em>Your words.</em></h1>
        <p>Apni authorized voice clone karein, text likhein aur natural AI audio generate karein.</p>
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
          
          {/* Google Login Button Added Here */}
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
              <h2>1. Create your voice</h2>
              <button className="secondary small" onClick={async () => { await supabase.auth.signOut(); setUser(null); }}>Log out</button>
            </div>
            <input value={name} onChange={e => setName(e.target.value)} placeholder="Voice name" />
            <input type="file" accept="audio/*" onChange={e => setFile(e.target.files?.[0] || null)} />
            <label className="check">
              <input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} />
              I confirm this is my voice or I have explicit permission to clone it.
            </label>
            <button disabled={busy} onClick={clone}>Create voice clone</button>
            {voiceId && <p className="success">Your Voice ID: <code>{voiceId}</code></p>}
          </section>

          <section className="card">
            <h2>2. Generate speech</h2>
            <input value={voiceId} onChange={e => setVoiceId(e.target.value)} placeholder="Paste your Voice ID" />
            <select value={lang} onChange={e => setLang(e.target.value)}>
              <option value="auto">Auto / Multilingual</option>
              <option value="en">English</option>
              <option value="hi">Hindi</option>
              <option value="ur">Urdu</option>
              <option value="es">Spanish</option>
              <option value="fr">French</option>
              <option value="de">German</option>
              <option value="ar">Arabic</option>
              <option value="zh">Chinese</option>
              <option value="ja">Japanese</option>
              <option value="ko">Korean</option>
              <option value="ru">Russian</option>
              <option value="it">Italian</option>
              <option value="pt">Portuguese</option>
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
