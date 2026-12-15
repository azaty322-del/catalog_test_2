'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import styles from './Logo.module.css';

interface LogoProps {
  locale?: string;
  title?: string;
}

export function Logo({ locale = 'ru', title }: LogoProps) {
  // Название каталога на текущем языке
  const siteTitle = title || (locale === 'en' ? 'Content Catalog' : 'Каталог контента');

  return (
    <Link
      href={`/${locale}`}
      className={styles.link + " " + styles.group}
    >
      {/* Фирменный графический знак UTV MEDIA */}
      <div className={styles.groupLayout}>
        <Image
          src="/logo_media_color.png"
          alt="UTV Media"
          width={156}
          height={72}
          priority
          className={styles.image}
        />
      </div>

      {/* Название сервиса с автоматическим переводом */}
      <span className={styles.emphasis}>
        {siteTitle}
      </span>
    </Link>
  );
}