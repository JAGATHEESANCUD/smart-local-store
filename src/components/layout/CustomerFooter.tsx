import Link from 'next/link';
import { MapPin, ShieldCheck, Store } from 'lucide-react';
import { NearSaveLogo } from '@/components/ui/NearSaveLogo';
import { useLanguage } from '@/components/providers/LanguageProvider';

export function CustomerFooter() {
  const { t } = useLanguage();

  return (
    <footer className="mt-20 border-t border-[var(--border)] bg-[var(--surface)] text-[var(--text)]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <Link href="/" className="inline-flex">
              <NearSaveLogo />
            </Link>
            <p className="mt-3 max-w-md text-sm text-[var(--text-muted)] leading-relaxed">
              {t(
                'உள்ளூர் கடைக்காரர்கள் பொருட்கள் வீணாவதைத் தடுக்கவும், அருகிலுள்ள குடும்பங்கள் காலாவதிக்கு முன் சிறந்த தள்ளுபடியில் பொருட்களைப் பெறவும் உதவும் தளம். ஆன்லைன் கட்டணம் இல்லை — நேரில் சென்று பணம் செலுத்திப் பெற்றுக்கொள்ளலாம்.',
                'Helping local shopkeepers cut food and product waste while families discover honest discounts before items expire. No online payments — hold and collect directly at the shop.'
              )}
            </p>
            <div className="mt-4 flex flex-wrap gap-2.5 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--image-bg)] border border-[var(--border)] px-3 py-1 font-medium text-[var(--text)]">
                <ShieldCheck className="h-3.5 w-3.5 text-[var(--price)]" />
                {t('காலாவதியான பொருட்கள் காட்டப்படாது', 'Zero expired items listed')}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--image-bg)] border border-[var(--border)] px-3 py-1 font-medium text-[var(--text)]">
                <MapPin className="h-3.5 w-3.5 text-[var(--price)]" />
                {t('உண்மையான தூரக் கணக்கீடு', 'Real distance discovery')}
              </span>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] font-sans">
              {t('கண்டறிய', 'Discover')}
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-[var(--text-muted)]">
              <li><Link href="/explore" className="hover:text-[var(--price)] transition">{t('பொருட்களைப் பார்க்க', 'Explore Products')}</Link></li>
              <li><Link href="/nearby-shops" className="hover:text-[var(--price)] transition">{t('அருகிலுள்ள கடைகள் & வரைபடம்', 'Nearby Shops & Map')}</Link></li>
              <li><Link href="/deals" className="hover:text-[var(--price)] transition">{t('தள்ளுபடி பொருட்கள்', 'Active Discounts')}</Link></li>
              <li><Link href="/apps" className="hover:text-[var(--price)] transition">{t('மொபைல் செயலிகள் (Buyer / Seller)', 'Mobile Apps (Buyer / Seller)')}</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] font-sans">
              {t('கடைக்காரர்களுக்கு', 'For Shopkeepers')}
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-[var(--text-muted)]">
              <li>
                <Link href="/contact-admin" className="inline-flex items-center gap-1.5 hover:text-[var(--price)] transition">
                  <Store className="h-3.5 w-3.5" />
                  {t('நிர்வாகியைத் தொடர்பு கொள்க', 'Contact Us')}
                </Link>
              </li>
              <li><Link href="/shopkeeper/login" className="hover:text-[var(--price)] transition">{t('கடைக்காரர் உள்நுழைவு', 'Shopkeeper Login')}</Link></li>
              <li><Link href="/dashboard" className="hover:text-[var(--price)] transition">{t('இருப்புப் பலகை', 'Inventory Dashboard')}</Link></li>
              <li><Link href="/dashboard/barcode" className="hover:text-[var(--price)] transition">{t('பார்கோடு ஸ்கேனர்', 'Barcode Scanner')}</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-[var(--border)] pt-6 text-xs text-[var(--text-muted)] sm:flex-row">
          <p>© {new Date().getFullYear()} NearSave — {t('சேமிப்போம்! வீணாவதைத் தடுப்போம்!', 'Save More. Waste Less.')}</p>
          <p>{t('நேரடி கடைக் கட்டணம் மற்றும் பெற்றுக்கொள்ளுதல் மட்டுமே.', 'In-store payment & physical collection only.')}</p>
        </div>
      </div>
    </footer>
  );
}
