import Link from 'next/link';
import { MapPin, ShieldCheck, Store } from 'lucide-react';
import { NearSaveLogo } from '@/components/ui/NearSaveLogo';

export function CustomerFooter() {
  return (
    <footer className="mt-20 border-t border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0B1120]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <Link href="/" className="inline-flex">
              <NearSaveLogo />
            </Link>
            <p className="mt-3 max-w-md text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              உள்ளூர் கடைக்காரர்கள் பொருட்கள் வீணாவதைத் தடுக்கவும், அருகிலுள்ள குடும்பங்கள்
              காலாவதிக்கு முன் சிறந்த தள்ளுபடியில் பொருட்களைப் பெறவும் உதவும் தளம். ஆன்லைன்
              கட்டணம் இல்லை — நேரில் சென்று பணம் செலுத்திப் பெற்றுக்கொள்ளலாம்.
            </p>
            <div className="mt-4 flex flex-wrap gap-2.5 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/70 px-3 py-1 font-medium text-emerald-700 dark:text-limeaccent-300">
                <ShieldCheck className="h-3.5 w-3.5" /> காலாவதியான பொருட்கள் காட்டப்படாது
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 dark:bg-brand-950/60 border border-brand-200 dark:border-brand-800/70 px-3 py-1 font-medium text-brand-700 dark:text-brand-300">
                <MapPin className="h-3.5 w-3.5" /> உண்மையான தூரக் கணக்கீடு
              </span>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              கண்டறிய
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li><Link href="/explore" className="hover:text-brand-600 dark:hover:text-limeaccent-300 transition">பொருட்களைப் பார்க்க</Link></li>
              <li><Link href="/nearby-shops" className="hover:text-brand-600 dark:hover:text-limeaccent-300 transition">அருகிலுள்ள கடைகள் & வரைபடம்</Link></li>
              <li><Link href="/deals" className="hover:text-brand-600 dark:hover:text-limeaccent-300 transition">தள்ளுபடி பொருட்கள்</Link></li>
              <li><Link href="/apps" className="hover:text-brand-600 dark:hover:text-limeaccent-300 transition">மொபைல் செயலிகள் (Buyer / Seller)</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              கடைக்காரர்களுக்கு
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <Link href="/contact-admin" className="inline-flex items-center gap-1.5 hover:text-brand-600 dark:hover:text-limeaccent-300 transition">
                  <Store className="h-3.5 w-3.5" /> நிர்வாகியைத் தொடர்பு கொள்க
                </Link>
              </li>
              <li><Link href="/shopkeeper/login" className="hover:text-brand-600 dark:hover:text-limeaccent-300 transition">கடைக்காரர் உள்நுழைவு</Link></li>
              <li><Link href="/dashboard" className="hover:text-brand-600 dark:hover:text-limeaccent-300 transition">இருப்புப் பலகை</Link></li>
              <li><Link href="/dashboard/barcode" className="hover:text-brand-600 dark:hover:text-limeaccent-300 transition">பார்கோடு ஸ்கேனர்</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-slate-100 dark:border-slate-800 pt-6 text-xs text-slate-500 dark:text-slate-400 sm:flex-row">
          <p>© {new Date().getFullYear()} NearSave — சேமிப்போம்! வீணாவதைத் தடுப்போம்! (Save More. Waste Less.)</p>
          <p>நேரடி கடைக் கட்டணம் மற்றும் பெற்றுக்கொள்ளுதல் மட்டுமே.</p>
        </div>
      </div>
    </footer>
  );
}
