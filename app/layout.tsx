import React from 'react';
import type { Metadata } from 'next';
import { Container } from '@/components/shared/Grid';
import 'bootstrap/dist/css/bootstrap.min.css';
import './globals.css';
import styles from './AppLayout.module.css';

export const metadata: Metadata = {
  title: 'UTV — Каталог контента',
  description: 'Современная экосистема качественного документального и научно-популярного контента',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ru" suppressHydrationWarning>
      <body className={styles.body}>
        <Container fluid className={styles.root}>
          {children}
        </Container>
      </body>
    </html>
  );
}
