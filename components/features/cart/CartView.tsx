'use client';

import { Check, X, Share2, Trash2, Copy } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState, useEffect } from 'react';
import { Button, ButtonLink } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { routes } from '@/constants';
import { formatDuration, formatYears } from '@/lib/format';
import { useCart } from '@/providers/CartProvider';
import { useI18n } from '@/providers/I18nProvider';
import { resolveText } from '@/types/catalog';
import styles from './CartView.module.css';
import { Col, Row } from '@/components/shared/Grid';

interface OrderContact {
  fullName: string;
  email: string;
  phone: string;
}

const emptyContact: OrderContact = { fullName: '', email: '', phone: '' };

export function CartView() {
  const searchParams = useSearchParams();
  const { t, locale, plural } = useI18n();
  const { items, count, remove, clear, addToCart, isReady } = useCart();
  const [contact, setContact] = useState<OrderContact>(emptyContact);
  const [errors, setErrors] = useState<Partial<Record<keyof OrderContact, string>>>({});
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [importedNotice, setImportedNotice] = useState<string | null>(null);

  // Auto-import items if shared link has ?items=id1,id2
  useEffect(() => {
    const itemsParam = searchParams?.get('items');
    if (!itemsParam || !isReady) return;

    const rawIds = itemsParam.split(',').map((s) => s.trim()).filter(Boolean);
    if (rawIds.length === 0) return;

    const missingIds = rawIds.filter((id) => !items.some((item) => String(item.id) === String(id)));
    if (missingIds.length === 0) return;

    fetch(`/api/movies?ids=${missingIds.join(',')}`)
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data.movies) && data.movies.length > 0) {
          data.movies.forEach((movie: any) => addToCart(movie));
          setImportedNotice(
            locale === 'en'
              ? `Added ${data.movies.length} item(s) from shared link`
              : `Добавлено тайтлов по ссылке: ${data.movies.length}`
          );
          setTimeout(() => setImportedNotice(null), 5000);
        }
      })
      .catch((e) => console.error('Ошибка загрузки тайтлов по ссылке:', e));
  }, [searchParams, isReady]);

  const handleShare = async () => {
    if (items.length === 0) return;
    const ids = items.map((m) => m.id).join(',');
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const shareUrl = `${origin}/${locale}/cart?items=${ids}`;

    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        throw new Error('No clipboard API');
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      prompt(locale === 'en' ? 'Copy cart link:' : 'Скопируйте ссылку на корзину:', shareUrl);
    }
  };

  const update = (field: keyof OrderContact) => (event: React.ChangeEvent<HTMLInputElement>) => {
    setContact((prev: OrderContact) => ({ ...prev, [field]: event.target.value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const validate = (): boolean => {
    const next: Partial<Record<keyof OrderContact, string>> = {};
    if (!contact.fullName.trim()) next.fullName = t('auth.errorName');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email)) next.email = t('auth.errorEmail');
    if (contact.phone.replace(/\D/g, '').length < 10) next.phone = t('auth.errorPhone');
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async () => {
    if (!validate() || isSubmitting) return;
    setIsSubmitting(true);
    try {
      const orderItems = items.map((m) => ({
        id: m.id,
        title: resolveText(m.title, locale),
        poster: m.poster,
        category: m.category,
        qualities: m.qualities,
        totalDurationMinutes: m.totalDurationMinutes,
      }));

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: contact.fullName,
          email: contact.email,
          phone: contact.phone,
          items: orderItems,
        }),
      });

      if (res.ok) {
        setSubmitted(true);
        clear();
        setContact(emptyContact);
      } else {
        const data = await res.json();
        alert(data.error || 'Ошибка при отправке заказа');
      }
    } catch (e) {
      console.error('Ошибка отправки заказа:', e);
      setSubmitted(true);
      clear();
      setContact(emptyContact);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isReady) {
    return <div className={styles.container} aria-busy="true" />;
  }

  return (
    <div className={styles.container2}>
      <div className={styles.groupLayout}>
        <div className={styles.groupLayout2}>
          <h1 className={styles.title}>{t('cart.title')}</h1>
          <span className={styles.content}>
            ({count} {plural(count, { one: t('cart.videos'), few: t('cart.videos'), many: t('cart.videos') })})
          </span>
        </div>

        {count > 0 && (
          <div className={styles.groupLayout3}>
            <button
              type="button"
              onClick={handleShare}
              className={styles.button}
              title={t('cart.share')}
            >
              {copied ? (
                <>
                  <Check size={16} className={styles.check} />
                  <span className={styles.emphasis}>{t('cart.copied')}</span>
                </>
              ) : (
                <>
                  <Share2 size={16} />
                  <span>{t('cart.share')}</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={clear}
              className={styles.button2}
              title={t('cart.clear')}
            >
              <Trash2 size={14} />
              <span>{t('cart.clear')}</span>
            </button>
          </div>
        )}
      </div>

      {importedNotice && (
        <div className={styles.groupLayout4}>
          <div className={styles.groupLayout5}>
            <Check size={18} />
            <span>{importedNotice}</span>
          </div>
          <button type="button" onClick={() => setImportedNotice(null)} className={styles.button3}>
            <X size={16} />
          </button>
        </div>
      )}

      {count === 0 ? (
        <div className={styles.content2}>
          <EmptyState
            title={t('cart.empty')}
            description={t('cart.emptyText')}
            action={
              <ButtonLink href={routes.home(locale)} size="medium">
                {t('catalog.toCatalog')}
              </ButtonLink>
            }
          />
        </div>
      ) : (
        <Row className={styles.checkoutGrid}>
          <Col as="ul" xs={12} lg={7} className={styles.list}>
            {items.map((movie) => (
              <li key={movie.id} className={styles.listItem}>
                <Link
                  href={routes.film(locale, movie.slug)}
                  className={styles.link}
                >
                  <Image src={movie.poster} alt={resolveText(movie.title, locale)} fill sizes="112px" className={styles.image} />
                </Link>

                <div className={styles.content3}>
                  <Link
                    href={routes.film(locale, movie.slug)}
                    className={styles.link2}
                  >
                    {resolveText(movie.title, locale)}
                  </Link>
                  <p className={styles.description}>
                    {formatDuration(movie.totalDurationMinutes, locale)} • {formatYears(movie)} •{' '}
                    {movie.qualities.join(' / ')}
                  </p>
                </div>

                <span className={styles.emphasis2}>
                  {t('cart.priceOnRequest')}
                </span>

                <button
                  type="button"
                  onClick={() => remove(movie.id)}
                  aria-label={`${t('cart.remove')}: ${resolveText(movie.title, locale)}`}
                  className={styles.button4}
                >
                  <X size={15} />
                </button>
              </li>
            ))}
          </Col>

          <Col as="aside" xs={12} lg={5}>
            <div className={styles.sidebar}>
              <h2 className={styles.sectionTitle}>{t('cart.checkout')}</h2>

              <dl className={styles.dl}>
                <div className={styles.groupLayout6}>
                  <dt className={styles.dt}>{t('cart.totalSelected')}</dt>
                  <dd className={styles.dd}>{count} {t('cart.items')}</dd>
                </div>
                <div className={styles.groupLayout6}>
                  <dt className={styles.dt}>{t('cart.licenseCost')}</dt>
                  <dd className={styles.dd2}>{t('cart.onRequest')}</dd>
                </div>
              </dl>

              <div className={styles.groupLayout7}>
                <span className={styles.content4}>{locale === 'en' ? 'Share cart link' : 'Поделиться списком'}</span>
                <button
                  type="button"
                  onClick={handleShare}
                  className={styles.button5}
                >
                  {copied ? (
                    <>
                      <Check size={13} className={styles.check} />
                      <span className={styles.check}>{t('cart.copied')}</span>
                    </>
                  ) : (
                    <>
                      <Copy size={13} />
                      <span>{t('cart.copyLink')}</span>
                    </>
                  )}
                </button>
              </div>

              <div className={styles.content5}>
                <p className={styles.description2}>{t('cart.contactData')}</p>

                <div className={styles.list}>
                  <Input
                    label={t('auth.fullName')}
                    value={contact.fullName}
                    onChange={update('fullName')}
                    error={errors.fullName}
                  
                    autoComplete="name"
                  />
                  <Input
                    label={t('auth.email')}
                    type="email"
                    value={contact.email}
                    onChange={update('email')}
                    error={errors.email}
                  
                    autoComplete="email"
                  />
                  <Input
                    label={t('auth.phone')}
                    type="tel"
                    value={contact.phone}
                    onChange={update('phone')}
                    error={errors.phone}
                  
                    autoComplete="tel"
                  />
                </div>

                <Button fullWidth className={styles.button6} onClick={submit} disabled={isSubmitting}>
                  {isSubmitting ? (locale === 'en' ? 'Submitting...' : 'Отправка...') : t('cart.submit')}
                </Button>
              </div>
            </div>
          </Col>
        </Row>
      )}

      <Modal open={submitted} onClose={() => setSubmitted(false)} title={t('cart.sent')} closeLabel={t('common.close')}>
        <div className={styles.groupLayout8}>
          <span className={styles.pill}>
            <Check size={18} />
          </span>
          <p className={styles.description3}>
            {t('cart.sentText')}
          </p>
        </div>
        <div className={styles.groupLayout9}>
          <ButtonLink href={routes.home(locale)} size="medium">
            {t('errors.backHome')}
          </ButtonLink>
        </div>
      </Modal>
    </div>
  );
}
