import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { open, readFile, readdir, rename, rm, stat, writeFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const MARKER = '.image-optimization-v1';
const LOCK = MARKER + '.lock';
const LOG = MARKER + '.log';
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
async function optimizeImage (sharp, file, format) {
  const { size, mode, ino, mtimeMs } = await stat(file);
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
    const current = await stat(file);
    if (current.ino === ino && current.mtimeMs === mtimeMs) await rename(temporary, file);
  } finally {
    await rm(temporary, { force: true });
  }
}

// Повторный запуск пропускает активный обработчик, а после его остановки может продолжить обход.
async function acquireLock () {
  try {
    await writeFile(LOCK, String(process.pid), { flag: 'wx' });
    return true;
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
  }

  const owner = Number(await readFile(LOCK, 'utf8').catch((error) => {
    if (error.code !== 'ENOENT') throw error;
    return '';
  }));
  if (!Number.isSafeInteger(owner) || owner <= 0) return false;
  try {
    process.kill(owner, 0);
    return false;
  } catch (error) {
    if (error.code !== 'ESRCH') return false;
  }

  await rm(LOCK, { force: true });
  try {
    await writeFile(LOCK, String(process.pid), { flag: 'wx' });
    return true;
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    return false;
  }
}

// Проходит по public и записывает маркер выполнения после обхода.
async function optimizeImages () {
  if (await stat(MARKER).then(() => true, () => false)) return;
  if (!await acquireLock()) return;

  try {
    if (await stat(MARKER).then(() => true, () => false)) return;

    console.info('Началась оптимизация изображений.');
    const { default: sharp } = await import('sharp');
    const entries = await readdir('public', { recursive: true, withFileTypes: true });
    for (const entry of entries) {
      const format = FORMATS.get(extname(entry.name).toLowerCase());
      if (!entry.isFile() || !format) continue;

      const file = join(entry.parentPath ?? entry.path, entry.name);
      try {
        await optimizeImage(sharp, file, format);
      } catch (error) {
        console.warn('Не удалось оптимизировать изображение', file, error.message);
      }
    }

    await writeFile(MARKER, '');
    console.info('Оптимизация изображений завершена.');
  } finally {
    await rm(LOCK, { force: true });
  }
}

// Отдельный процесс пишет в свой журнал и сразу освобождает запуск npm.
async function startInBackground () {
  if (await stat(MARKER).then(() => true, () => false)) return;
  const log = await open(LOG, 'a');
  try {
    const worker = spawn(process.execPath, [fileURLToPath(import.meta.url)], {
      detached: true,
      stdio: ['ignore', log.fd, log.fd]
    });
    worker.on('error', (error) => console.warn('Не удалось запустить оптимизацию изображений', error.message));
    worker.unref();
  } finally {
    await log.close();
  }
}

const run = process.argv.includes('--background') ? startInBackground : optimizeImages;
await run().catch((error) => {
  console.warn('Не удалось выполнить оптимизацию изображений', error.message);
});
