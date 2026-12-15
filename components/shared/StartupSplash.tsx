'use client';

import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { usePathname } from 'next/navigation';
import { startupMotion } from '@/lib/startup-motion';
import styles from './StartupSplash.module.css';

const LOGO = '/logo_media_color.png';
const LOGO_WIDTH = 820;
const MEDIA_LETTERS = [
  { letter: 'M', left: 74, right: 137 },
  { letter: 'E', left: 244, right: 286 },
  { letter: 'D', left: 393, right: 443 },
  { letter: 'I', left: 550, right: 566 },
  { letter: 'A', left: 671, right: 728 },
];

// Маска открывает рамку в обе стороны от центра верхней границы.
function outlineMask (angle: number): string {
  return `conic-gradient(black 0deg ${angle}deg, transparent ${angle}deg ${360 - angle}deg, black ${360 - angle}deg 360deg)`;
}

// Корневая обёртка сохраняет состояние заставки при переходах внутри каталога.
export function StartupSplash () {
  const [finished, setFinished] = useState(false);
  const reduceMotion = useReducedMotion();
  const english = usePathname()?.split('/')[1] === 'en';

  if (finished) return null;

  return (
    <motion.div
      className={styles.overlay}
      aria-hidden="true"
      initial={{ opacity: 1 }}
      animate={{ opacity: [1, 1, 0] }}
      transition={reduceMotion ? { duration: 0 } : startupMotion.screen}
      onAnimationComplete={() => setFinished(true)}
    >
      <motion.div
        className={styles.frame}
        initial={{ maskImage: outlineMask(0) }}
        animate={{ maskImage: outlineMask(180) }}
        transition={startupMotion.frame}
      />

      <div className={styles.content}>
        <div className={styles.logo}>
          <motion.img
            src={LOGO}
            alt=""
            className={styles.mark}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: reduceMotion ? 0.9 : 1 }}
            transition={startupMotion.logo}
          />
          {MEDIA_LETTERS.map(({ letter, left, right }, index) => (
            <motion.img
              key={letter}
              src={LOGO}
              alt=""
              style={{ clipPath: `inset(87% ${100 - right / LOGO_WIDTH * 100}% 0 ${left / LOGO_WIDTH * 100}%)` }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{
                ...startupMotion.letter,
                delay: startupMotion.letter.delay + index * startupMotion.letterStagger,
              }}
            />
          ))}
        </div>

        <motion.p
          className={styles.message}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={startupMotion.message}
        >
          <span>{english ? 'A modern ecosystem for high-quality' : 'Современная экосистема качественного'}</span>
          <span>{english ? 'documentary and popular science content.' : 'документального и научно-популярного контента.'}</span>
        </motion.p>
        <motion.p
          className={styles.tagline}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={startupMotion.tagline}
        >
          {english ? 'Explore the world with us.' : 'Исследуйте мир с нами.'}
        </motion.p>
      </div>
    </motion.div>
  );
}
