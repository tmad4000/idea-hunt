import type { Metadata } from 'next';
import { AuthProvider } from '@/components/AuthContext';
import Header from '@/components/Header';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://ideahunt.globalbr.ai'),
  title: 'Idea Hunt — Ideas that change the world',
  description: 'Discover, share, and develop ideas worth building.',
  openGraph: {
    title: 'Idea Hunt — Ideas that change the world',
    description: 'Discover, share, and develop ideas worth building. A community for world-changing ideas with provenance tracking.',
    siteName: 'Idea Hunt',
    type: 'website',
  },
  twitter: {
    card: 'summary',
    title: 'Idea Hunt',
    description: 'Discover, share, and develop ideas worth building.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,200..800&family=Manrope:wght@300..800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <AuthProvider>
          <Header />
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
