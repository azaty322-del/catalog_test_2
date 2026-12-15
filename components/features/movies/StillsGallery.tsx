'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import styles from './StillsGallery.module.css';
import { Col, Row } from '@/components/shared/Grid';

interface StillsGalleryProps {
  stills: string[];
  movieTitle?: string;
}

export function StillsGallery({ stills, movieTitle = '' }: StillsGalleryProps) {
  const [currentIndex, setCurrentIndex] = useState<number | null>(null);

  const isOpen = currentIndex !== null;
  const total = stills.length;

  const handleClose = useCallback(() => {
    setCurrentIndex(null);
  }, []);

  const handlePrev = useCallback((e?: React.MouseEvent) => {
    e?.stopPropagation();
    setCurrentIndex((prev) => (prev !== null ? (prev - 1 + total) % total : null));
  }, [total]);

  const handleNext = useCallback((e?: React.MouseEvent) => {
    e?.stopPropagation();
    setCurrentIndex((prev) => (prev !== null ? (prev + 1) % total : null));
  }, [total]);

  // Управление с клавиатуры (Esc для закрытия, стрелки для листания)
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
      if (e.key === 'ArrowLeft') handlePrev();
      if (e.key === 'ArrowRight') handleNext();
    };

    window.addEventListener('keydown', handleKeyDown);
    // Блокируем прокрутку основного сайта при открытом просмотре
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, handleClose, handlePrev, handleNext]);

  if (!stills || stills.length === 0) return null;

  return (
    <section className={styles.section}>
      {/* Сетка превью кадров */}
      <Row xs={2} sm={3} md={4} className={styles.thumbnails}>
        {stills.map((src, index) => (
          <Col key={index}>
            <button
              type="button"
              onClick={() => setCurrentIndex(index)}
              className={styles.button}
            >
              <img
                src={src}
                alt={`${movieTitle} — кадр ${index + 1}`}
                className={styles.image}
              />
            </button>
          </Col>
        ))}
      </Row>

      {/* Модальное окно с затемнением фона */}
      {isOpen && currentIndex !== null && (
        <div
          onClick={handleClose}
          className={styles.groupLayout}
        >
          {/* Кнопка закрытия (крестик) */}
          <button
            type="button"
            onClick={handleClose}
            aria-label="Закрыть"
            className={styles.button2}
          >
            <X size={24} />
          </button>

          {/* Счетчик кадров */}
          {total > 1 && (
            <div className={styles.pill}>
              {currentIndex + 1} / {total}
            </div>
          )}

          {/* Стрелка влево (Предыдущий кадр) */}
          {total > 1 && (
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Предыдущий кадр"
              className={styles.button3}
            >
              <ChevronLeft size={28} />
            </button>
          )}

          {/* Увеличенное изображение */}
          <div
            onClick={(e) => e.stopPropagation()}
            className={styles.content}
          >
            <img
              src={stills[currentIndex]}
              alt={`${movieTitle} — кадр ${currentIndex + 1}`}
              className={styles.image2}
            />
          </div>

          {/* Стрелка вправо (Следующий кадр) */}
          {total > 1 && (
            <button
              type="button"
              onClick={handleNext}
              aria-label="Следующий кадр"
              className={styles.button4}
            >
              <ChevronRight size={28} />
            </button>
          )}
        </div>
      )}
    </section>
  );
}
