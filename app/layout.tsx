import './globals.css';
import type { ReactNode } from 'react';

export const metadata = {
  title: 'VoiceX AI',
  description: 'AI Voice Cloning and Multilingual Voice Generation Platform',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
