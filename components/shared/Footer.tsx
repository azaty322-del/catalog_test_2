import React from 'react';
import Link from 'next/link';
import { Locale, getTranslator } from '@/lib/i18n';

export function Footer({ locale }: { locale: Locale }) {
  const t = getTranslator(locale);
  const siteTitle = locale === 'en' ? 'Content Catalog' : 'Каталог контента';

  return (
    <footer className="mt-20 border-t border-slate-100 bg-white pt-12 pb-8 text-xs text-slate-500">
      <div className="mx-auto max-w-[1400px] px-6 lg:px-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
          {/* Колонка 1: Логотип и Описание */}
          <div className="space-y-4 max-w-sm">
            <div className="flex items-center gap-3">
              <img src="/logo_media_color.png" alt="UTV" className="h-6 w-auto object-contain" />
              <span className="font-bold text-slate-900 text-sm">{siteTitle}</span>
            </div>
            <p className="leading-relaxed text-slate-500">
              {t('footer.about')}
            </p>
          </div>

          {/* Колонка 2: Контакты */}
          <div className="space-y-2">
            <h4 className="font-bold text-slate-900 text-sm mb-3">{t('footer.contacts')}</h4>
            <p className="font-medium text-slate-700">{locale === 'en' ? 'LLC "Firma "BIS"' : 'ООО "Фирма "БИС"'}</p>
            <p>
              <a href="tel:+73472927755" className="hover:text-[#ff5a1f] transition-colors">
                +7 (347) 292-77-55
              </a>
            </p>
            <p>
              <a href="tel:+79871402791" className="hover:text-[#ff5a1f] transition-colors">
                +7 (987) 140-27-91
              </a>
            </p>
            <p>
              <a href="mailto:export@ufanet.ru" className="hover:text-[#ff5a1f] transition-colors">
                export@ufanet.ru
              </a>
            </p>
          </div>

          {/* Колонка 3: Правовая информация */}
          <div className="space-y-2">
            <h4 className="font-bold text-slate-900 text-sm mb-3">{t('footer.legal')}</h4>
            <p>
              <Link href={`/${locale}/privacy`} className="text-[#ff5a1f] hover:underline">
                {t('footer.privacy')}
              </Link>
            </p>
            <p>
              <Link href={`/${locale}/terms`} className="hover:text-[#ff5a1f] transition-colors">
                {t('footer.terms')}
              </Link>
            </p>
          </div>
        </div>

        {/* Нижняя строчка */}
        <div className="flex flex-col sm:flex-row items-center justify-between border-t border-slate-100 pt-6 text-slate-400">
          <p>© 2026 {siteTitle}. {t('footer.rights')}</p>
          <p>{t('footer.city')}</p>
        </div>
      </div>
    </footer>
  );
}
export default Footer;