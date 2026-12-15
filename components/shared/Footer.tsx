import React from 'react';
import Link from 'next/link';
import { Locale, getTranslator } from '@/lib/i18n';
import styles from './Footer.module.css';

export function Footer({ locale }: { locale: Locale }) {
  const t = getTranslator(locale);
  const siteTitle = locale === 'en' ? 'Content Catalog' : 'Каталог контента';

  return (
    <footer className={styles.footer}>
      <div className={styles.container}>
        <div className={styles.grid}>
          {/* Колонка 1: Логотип и Описание */}
          <div className={styles.stack}>
            <div className={styles.groupLayout}>
              <img src="/logo_media_color.png" alt="UTV" className={styles.image} />
              <span className={styles.emphasis}>{siteTitle}</span>
            </div>
            <p className={styles.description}>
              {t('footer.about')}
            </p>
          </div>

          {/* Колонка 2: Контакты */}
          <div className={styles.stack2}>
            <h4 className={styles.subheading}>{t('footer.contacts')}</h4>
            <p className={styles.description2}>{locale === 'en' ? 'LLC "Firma "BIS"' : 'ООО "Фирма "БИС"'}</p>
            <p>
              <a href="tel:+73472927755" className={styles.link}>
                +7 (347) 292-77-55
              </a>
            </p>
            <p>
              <a href="tel:+79871402791" className={styles.link}>
                +7 (987) 140-27-91
              </a>
            </p>
            <p>
              <a href="mailto:export@ufanet.ru" className={styles.link}>
                export@ufanet.ru
              </a>
            </p>
          </div>

          {/* Колонка 3: Правовая информация */}
          <div className={styles.stack2}>
            <h4 className={styles.subheading}>{t('footer.legal')}</h4>
            <p>
              <Link href={`/${locale}/privacy`} className={styles.link2}>
                {t('footer.privacy')}
              </Link>
            </p>
            <p>
              <Link href={`/${locale}/terms`} className={styles.link}>
                {t('footer.terms')}
              </Link>
            </p>
          </div>
        </div>

        {/* Нижняя строчка */}
        <div className={styles.groupLayout2}>
          <p>© 2026 {siteTitle}. {t('footer.rights')}</p>
          <p>{t('footer.city')}</p>
        </div>
      </div>
    </footer>
  );
}
export default Footer;