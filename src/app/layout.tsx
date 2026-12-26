import type { Metadata, Viewport } from 'next';
import { Inter, Playfair_Display, Noto_Sans_Tamil } from 'next/font/google';
import './globals.css';
import { AppProviders } from '@/components/providers/AppProviders';
import { isSupabaseConfigured } from '@/lib/supabase/config';

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-inter',
  display: 'swap',
});

const playfair = Playfair_Display({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-display',
  display: 'swap',
});

const notoTamil = Noto_Sans_Tamil({
  subsets: ['tamil'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-tamil',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'NearSave — சேமிப்போம்! வீணாவதைத் தடுப்போம்!',
  description:
    'அருகிலுள்ள கடைகளில் காலாவதிக்கு முந்தைய சிறந்த தள்ளுபடிகளைக் கண்டறியுங்கள். பணத்தைச் சேமியுங்கள், பொருட்கள் வீணாவதைத் தடுங்கள்.',
  manifest: '/manifest.json',
  icons: {
    icon: [{ url: '/nearsave-logo.webp', type: 'image/webp' }],
    apple: [{ url: '/nearsave-logo.webp', type: 'image/webp' }],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#0D9488' },
    { media: '(prefers-color-scheme: dark)', color: '#0F172A' },
  ],
};

// Prevents light/dark flash before React hydrates; Oceanic Teal Light is default
const themeInitScript = `
(function() {
  try {
    var mode = localStorage.getItem('nearsave_theme') || 'light';
    var dark = mode === 'dark' || (mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    if (dark) document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const isLiveSupabase = isSupabaseConfigured();

  return (
    <html
      lang="ta"
      translate="no"
      suppressHydrationWarning
      className={`${inter.variable} ${playfair.variable} ${notoTamil.variable}`}
    >
      <head>
        <meta name="google" content="notranslate" />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-screen bg-[var(--bg)] text-[var(--text)] antialiased">
        <div className="relative z-[1]">
          <AppProviders isLiveSupabase={isLiveSupabase}>{children}</AppProviders>
        </div>
      </body>
    </html>
  );
}
