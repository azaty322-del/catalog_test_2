import { randomUUID } from 'node:crypto';
import { readdir, rename, rm, stat, writeFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import sharp from 'sharp';

const MAX_SIDE = 1600;
const SMALL_IMAGE_BYTES = 128 * 1024;
const FORMATS = new Map([
  ['.jpg', 'jpeg'],
  ['.jpeg', 'jpeg'],
  ['.png', 'png'],
  ['.webp', 'webp'],
  ['.gif', 'gif']
]);

// Сохраняет формат и адрес изображения. Замена происходит только после записи меньшего файла.
async function optimizeImage (file, format) {
  const { size, mode } = await stat(file);
  const image = sharp(file, { animated: true, autoOrient: true });
  const { width, height, pageHeight } = await image.metadata();
  if (size <= SMALL_IMAGE_BYTES && Math.max(width, pageHeight ?? height) <= MAX_SIDE) return;

  const optimized = await image
    .resize(MAX_SIDE, MAX_SIDE, { fit: 'inside', withoutEnlargement: true })
    .toFormat(format, { quality: 80, compressionLevel: 9 })
    .toBuffer();
  if (optimized.length >= size) return;

  const temporary = file + '.' + randomUUID() + '.tmp';
  try {
    await writeFile(temporary, optimized, { flag: 'wx', mode });
    await rename(temporary, file);
  } finally {
    await rm(temporary, { force: true });
  }
}

// Проходит по public и записывает маркер выполнения после обхода.
async function optimizeImages () {
  const marker = '.image-optimization-v1';
  try {
    await stat(marker);
    return;
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }

  const entries = await readdir('public', { recursive: true, withFileTypes: true });
  for (const entry of entries) {
    const format = FORMATS.get(extname(entry.name).toLowerCase());
    if (!entry.isFile() || !format) continue;

    const file = join(entry.parentPath ?? entry.path, entry.name);
    try {
      await optimizeImage(file, format);
    } catch (error) {
      console.warn('Не удалось оптимизировать изображение', file, error.message);
    }
  }

  await writeFile(marker, '');
}

await optimizeImages().catch((error) => {
  console.warn('Не удалось завершить оптимизацию изображений', error.message);
});
