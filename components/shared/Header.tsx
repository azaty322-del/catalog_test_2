'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { Search, ChevronDown, User, ShoppingCart } from 'lucide-react';
import { Locale } from '@/lib/i18n';
import { Category } from '@/types/catalog';
import { useCart } from '@/providers/CartProvider';
import styles from './Header.module.css';

interface HeaderProps {
  locale: Locale;
  categories: Category[];
}

export function Header({ locale, categories }: HeaderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { items } = useCart();
  const cartCount = items?.length || 0;

  const currentCategory = searchParams.get('category') || '';
  const currentQuery = searchParams.get('q') || '';
  const isNewest = pathname === `/${locale}` && searchParams.get('sort') === 'newest';

  const [searchQuery, setSearchQuery] = useState(currentQuery);
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    setSearchQuery(currentQuery);
  }, [currentQuery]);

  const mainCategories = categories.slice(0, 3);
  const moreCategories = categories.slice(3);

  const getLocalePath = (targetLocale: string) => {
    if (!pathname) return `/${targetLocale}`;
    const segments = pathname.split('/');
    segments[1] = targetLocale;
    const query = searchParams.toString();
    return `${segments.join('/') || `/${targetLocale}`}${query ? `?${query}` : ''}`;
  };

  const handleMouseEnter = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setIsMoreOpen(true);
  };

  const handleMouseLeave = () => {
    timeoutRef.current = setTimeout(() => {
      setIsMoreOpen(false);
    }, 150);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    router.push(`/${locale}?${params.toString()}`);
  };

  return (
    <header className={styles.header}>
      <div className={styles.container}>
        {/* Логотип + Меню категорий + Язык */}
        <div className={styles.groupLayout}>
          <Link href={`/${locale}`} className={styles.link}>
            <img
              src="/logo_media_color.png"
              alt="UTV"
              className={styles.image}
            />
          </Link>

          <Link
            href={`/${locale}?sort=newest`}
            className={styles.newestLink}
            aria-current={isNewest ? 'page' : undefined}
          >
            {locale === 'en' ? 'New' : 'Новое'}
          </Link>

          <nav className={styles.navigation}>
            {mainCategories.map((c) => {
              const title = typeof c.title === 'object' && c.title !== null
                ? (c.title[locale] || c.title.ru)
                : ((c as any).name || c.slug);
              const isActive = currentCategory === c.slug;
              return (
                <Link
                  key={c.slug}
                  href={`/${locale}?category=${c.slug}`}
                  className={`${styles.link2} ${isActive ? styles.linkActive : styles.linkDefault}`}
                >
                  {title}
                </Link>
              );
            })}

            {/* Выпадающий список «Ещё» */}
            {moreCategories.length > 0 && (
              <div
                className={styles.content}
                onMouseEnter={handleMouseEnter}
                onMouseLeave={handleMouseLeave}
              >
                <div className={styles.groupLayout2}>
                  <span>{locale === 'en' ? 'More' : 'Ещё'}</span>
                  <ChevronDown
                    size={14}
                    className={`${styles.chevronDown} ${isMoreOpen ? styles.chevronDownActive : ''}`}
                  />
                </div>

                {isMoreOpen && (
                  <div className={styles.content2}>
                    {moreCategories.map((c) => {
                      const title = typeof c.title === 'object' && c.title !== null
                        ? (c.title[locale] || c.title.ru)
                        : ((c as any).name || c.slug);
                      const isActive = currentCategory === c.slug;
                      return (
                        <Link
                          key={c.slug}
                          href={`/${locale}?category=${c.slug}`}
                          onClick={() => setIsMoreOpen(false)}
                          className={`${styles.link3} ${isActive
                              ? styles.linkActive2
                              : styles.linkDefault2}`}
                        >
                          {title}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Переключатель языка RU / EN */}
            <div className={styles.groupLayout3}>
              <Link
                href={getLocalePath('ru')}
                className={`${styles.link2} ${locale === 'ru' ? styles.linkActive3 : styles.linkDefault3}`}
              >
                RU
              </Link>
              <span className={styles.content3}>/</span>
              <Link
                href={getLocalePath('en')}
                className={`${styles.link2} ${locale === 'en' ? styles.linkActive3 : styles.linkDefault3}`}
              >
                EN
              </Link>
            </div>
          </nav>
        </div>

        {/* Правый блок: Поиск + Корзина + Профиль */}
        <div className={styles.groupLayout4}>
          <form onSubmit={handleSearch} className={styles.form}>
            <button
              type="submit"
              className={styles.button}
              aria-label={locale === 'en' ? 'Search' : 'Поиск'}
            >
              <Search size={15} />
            </button>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label={locale === 'en' ? 'Search by title or tag' : 'Поиск по названию или тегу'}
              placeholder={locale === 'en' ? 'Search by title or tag...' : 'Поиск по названию или тегу...'}
              className={styles.input}
            />
          </form>

          {/* Иконка корзины с бейджем количества */}
          <Link
            href={`/${locale}/cart`}
            className={styles.link4}
            title={locale === 'en' ? 'Cart' : 'Корзина'}
          >
            <ShoppingCart size={18} />
            {cartCount > 0 && (
              <span className={styles.pill}>
                {cartCount}
              </span>
            )}
          </Link>

          {/* Профиль */}
          <Link
            href={`/${locale}/account`}
            className={styles.link5}
            title={locale === 'en' ? 'Account' : 'Личный кабинет'}
          >
            <User size={18} className={styles.user} />
          </Link>
        </div>
      </div>
    </header>
  );
}
export default Header;
