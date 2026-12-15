const MAX_POSTER_MEGABYTES = 5;

export const POSTER_LIMITS = {
  megabytes: MAX_POSTER_MEGABYTES,
  maxBytes: MAX_POSTER_MEGABYTES * 1024 * 1024,
  maxWidth: 3840,
  maxHeight: 2160,
};

export const POSTER_SIZE_ERROR = `Файл постера превышает ${POSTER_LIMITS.megabytes} МБ.`;
