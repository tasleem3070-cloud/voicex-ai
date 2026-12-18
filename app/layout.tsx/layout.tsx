import type { Metadata } from 'next';
import './style.css';
export const metadata: Metadata = { title: 'VoiceX AI', description: 'Your voice, your words, powered by AI.' };
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="en"><body>{children}</body></html>; }
