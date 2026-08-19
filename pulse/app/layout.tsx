import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'PULSE — one tap, one rhythm, one number',
  description: 'A new daily rhythm game. Match the pulse. Share your number.',
  openGraph: {
    title: 'PULSE',
    description: 'A new daily rhythm game. Match the pulse. Share your number.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'PULSE',
    description: 'A new daily rhythm game. Match the pulse. Share your number.',
  },
};

export const viewport: Viewport = {
  themeColor: '#070713',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
      </head>
      <body>{children}</body>
    </html>
  );
}
