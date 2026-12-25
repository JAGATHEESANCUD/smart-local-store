import type { Metadata, Viewport } from 'next';
import { Inter, Noto_Sans_Tamil } from 'next/font/google';
import './globals.css';
import { AppProviders } from '@/components/providers/AppProviders';
import { isSupabaseConfigured } from '@/lib/supabase/config';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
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
    icon: [{ url: '/icon.svg', type: 'image/svg+xml' }],
    apple: [{ url: '/apple-icon.svg', type: 'image/svg+xml' }],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#7C3AED' },
    { media: '(prefers-color-scheme: dark)', color: '#0B1120' },
  ],
};

// Prevents light/dark flash before React hydrates
const themeInitScript = `
(function() {
  try {
    var mode = localStorage.getItem('nearsave_theme') || 'light';
    var dark = mode === 'dark' || (mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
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
    <html lang="ta" translate="no" suppressHydrationWarning className={`${inter.variable} ${notoTamil.variable}`}>
      <head>
        <meta name="google" content="notranslate" />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-screen bg-[#F7F9FC] text-[#0F172A] dark:bg-[#0B1120] dark:text-[#F1F5F9] antialiased">
        <AppProviders isLiveSupabase={isLiveSupabase}>{children}</AppProviders>
      </body>
    </html>
  );
}
