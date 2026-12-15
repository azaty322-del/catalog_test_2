import { Suspense } from 'react';
import type { Metadata } from 'next';
import { CartView } from '@/components/features/cart/CartView';
import { getTranslator } from '@/lib/i18n';
import type { Locale } from '@/types/catalog';
import styles from './CartPage.module.css';

export async function generateMetadata({ params }: { params: { locale: Locale } }): Promise<Metadata> {
  return { title: getTranslator(params.locale)('cart.title') };
}

export default function CartPage() {
  return (
    <Suspense fallback={<div className={styles.container} aria-busy="true" />}>
      <CartView />
    </Suspense>
  );
}
