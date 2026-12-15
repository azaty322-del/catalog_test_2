import { NextResponse } from 'next/server';
import { mkdir, writeFile } from 'fs/promises';
import path from 'path';
import sharp from 'sharp';
import { logger } from '@/lib/logger';
import { POSTER_LIMITS, POSTER_SIZE_ERROR } from '@/lib/poster-upload';

const IMAGE_FORMATS = new Map([
  ['.jpg', 'jpeg'],
  ['.jpeg', 'jpeg'],
  ['.png', 'png'],
  ['.webp', 'webp'],
  ['.gif', 'gif'],
  ['.svg', 'svg'],
]);

// Сверяет формат и фактические размеры постера перед записью файла.
async function validatePoster(buffer: Buffer, format: string): Promise<Response | undefined> {
  const metadata = await sharp(buffer).metadata().catch(() => undefined);
  if (!metadata || !metadata.autoOrient.width || !metadata.autoOrient.height) {
    return NextResponse.json({ error: 'Не удалось прочитать изображение постера.' }, { status: 400 });
  }

  if (metadata.format !== format) {
    return NextResponse.json({ error: 'Содержимое постера не соответствует расширению файла.' }, { status: 415 });
  }

  const { width, height } = metadata.autoOrient;
  const imageHeight = metadata.pageHeight ?? height;
  if (width > POSTER_LIMITS.maxWidth || imageHeight > POSTER_LIMITS.maxHeight) {
    return NextResponse.json({
      error: `Постер имеет размер ${width} × ${imageHeight} px. Максимум — ${POSTER_LIMITS.maxWidth} × ${POSTER_LIMITS.maxHeight} px.`,
    }, { status: 400 });
  }
}

// Сохраняет загруженное изображение и возвращает его адрес.
export const POST = async (request: Request): Promise<Response> => {
  try {
    const data = await request.formData();
    const file = data.get('file');

    if (!file || typeof file === 'string') {
      return NextResponse.json({ error: 'Файл не найден' }, { status: 400 });
    }

    const ext = path.extname(file.name).toLowerCase() || '.jpg';
    const format = IMAGE_FORMATS.get(ext);
    if (!format) {
      return NextResponse.json({ error: 'Недопустимый формат файла. Разрешены только изображения.' }, { status: 400 });
    }

    const isPoster = data.get('kind') !== 'still';
    if (isPoster && file.size > POSTER_LIMITS.maxBytes) {
      return NextResponse.json({ error: POSTER_SIZE_ERROR }, { status: 413 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    if (isPoster) {
      const error = await validatePoster(buffer, format);
      if (error) return error;
    }

    // Гарантируем существование директории на сервере
    const uploadDir = path.join(process.cwd(), 'public', 'uploads');
    await mkdir(uploadDir, { recursive: true });

    // Генерируем уникальное имя файла
    const filename = `${Date.now()}-${Math.random().toString(36).substring(2, 8)}${ext}`;
    const filePath = path.join(uploadDir, filename);

    await writeFile(filePath, buffer);

    logger.info('IMAGE_UPLOAD_SUCCESS', { filename, size: buffer.length });

    // Через API-роут: в проде Next не отдаёт файлы, добавленные в public/ после сборки
    return NextResponse.json({ url: `/api/uploads/${filename}` });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : undefined;
    logger.error('IMAGE_UPLOAD_ERROR', { error: message });
    return NextResponse.json({ error: 'Ошибка сохранения файла: ' + message }, { status: 500 });
  }
};
