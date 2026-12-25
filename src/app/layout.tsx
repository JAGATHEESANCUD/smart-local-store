import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans, Noto_Sans_Tamil } from 'next/font/google';
import './globals.css';
import { AppProviders } from '@/components/providers/AppProviders';
import { isSupabaseConfigured } from '@/lib/supabase/config';

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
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
    <html lang="ta" translate="no" suppressHydrationWarning className={`${jakarta.variable} ${notoTamil.variable}`}>
      <head>
        <meta name="google" content="notranslate" />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-screen bg-[#FAFAF8] text-[#111827] dark:bg-[#0B0F14] dark:text-[#F3F4F6] antialiased">
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0 opacity-[0.025] dark:opacity-[0.04]"
          style={{
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
          }}
        />
        <div className="relative z-[1]">
          <AppProviders isLiveSupabase={isLiveSupabase}>{children}</AppProviders>
        </div>
      </body>
    </html>
  );
}
