'use client';

import React, { useState, useEffect, useMemo, ChangeEvent } from 'react';
import Link from 'next/link';
import { useAuth } from '@/providers/AuthProvider';
import { POSTER_LIMITS, POSTER_SIZE_ERROR } from '@/lib/poster-upload';
import {
  LayoutGrid,
  Film,
  Folder,
  ShoppingCart,
  Users,
  Settings,
  Plus,
  Pencil,
  Trash2,
  ArrowLeft,
  X,
  FileText,
  Download,
  Upload,
  Shield,
  RefreshCw,
  Eye,
  AlertCircle,
} from 'lucide-react';
import styles from './AdminDashboard.module.css';

type Tab = 'dashboard' | 'categories' | 'movies' | 'orders' | 'users' | 'settings' | 'logs';

interface MovieItem {
  id: string;
  title: string;
  description: string;
  category: string;
  categoryId: string;
  year: number;
  quality: string;
  duration: string;
  status: 'Опубликован' | 'Черновик';
  poster: string;
  trailerUrl: string;
  stills: string[];
  tags: string[];
  country: string;
  ageRating: string;
  audioLang: string;
  territory: string;
  rightsPeriod: string;
  views?: number;
}

// 10 эталонных категорий с привязкой английских синонимов
const CATEGORY_MAP = [
  { slug: 'nature', ru: 'Природа', synonyms: ['nature', 'природа', 'дикая природа'] },
  { slug: 'travel', ru: 'Путешествия', synonyms: ['travel', 'путешествия', 'туризм'] },
  { slug: 'culinary', ru: 'Кулинария и еда', synonyms: ['culinary', 'cooking', 'food', 'кулинария', 'кулинария и еда', 'еда'] },
  { slug: 'science', ru: 'Научпоп', synonyms: ['science', 'popular-science', 'popular_science', 'научпоп', 'наука'] },
  { slug: 'educational', ru: 'Познавательный', synonyms: ['educational', 'education', 'познавательный', 'познавательное'] },
  { slug: 'experts', ru: 'Эксперты', synonyms: ['experts', 'expert', 'эксперты'] },
  { slug: 'garden', ru: 'Дача и сад', synonyms: ['garden', 'dacha', 'дача и сад', 'дача', 'сад'] },
  { slug: 'kids', ru: 'Детям и подросткам', synonyms: ['kids', 'children', 'детям и подросткам', 'детям', 'подросткам'] },
  { slug: 'workout', ru: 'Тренировки', synonyms: ['workout', 'workouts', 'sport', 'sports', 'fitness', 'тренировки', 'спорт'] },
  { slug: 'on-demand', ru: 'Под запрос', synonyms: ['on-demand', 'on_demand', 'ondemand', 'request', 'custom', 'под запрос'] },
];

function normalizeToRussianCategory(val: any): string {
  if (!val) return 'Природа';
  const str = (typeof val === 'object' ? (val.ru || val.en || '') : String(val)).toLowerCase().trim();
  for (const item of CATEGORY_MAP) {
    if (item.synonyms.some((s) => str === s || str.includes(s) || s.includes(str))) {
      return item.ru;
    }
  }
  return typeof val === 'object' ? (val.ru || val.en || 'Природа') : String(val);
}

function getCategorySlug(val: any): string {
  if (!val) return 'nature';
  const str = (typeof val === 'object' ? (val.ru || val.en || '') : String(val)).toLowerCase().trim();
  for (const item of CATEGORY_MAP) {
    if (item.synonyms.some((s) => str === s || str.includes(s) || s.includes(str))) {
      return item.slug;
    }
  }
  return str;
}

function formatCount(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod100 >= 11 && mod100 <= 19) return `${count} тайтлов`;
  if (mod10 === 1) return `${count} тайтл`;
  if (mod10 >= 2 && mod10 <= 4) return `${count} тайтла`;
  return `${count} тайтлов`;
}

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Дашборд', icon: LayoutGrid },
  { id: 'movies', label: 'Тайтлы', icon: Film },
  { id: 'categories', label: 'Категории', icon: Folder },
  { id: 'orders', label: 'Заказы', icon: ShoppingCart },
  { id: 'logs', label: 'Логи и Аудит', icon: FileText },
  { id: 'users', label: 'Пользователи', icon: Users },
  { id: 'settings', label: 'Настройки', icon: Settings },
];

export interface AdminDashboardProps {
  movies?: any[];
  categories?: any[];
}

export function AdminDashboard({ movies: _initialMovies, categories: _initialCategories }: AdminDashboardProps = {}) {
  const [tab, setTab] = useState<Tab>('dashboard');
  const { user } = useAuth();
  const userName = user?.fullName || user?.email || '';
  const userInitials = userName.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  const [movies, setMovies] = useState<MovieItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [_ordersLoading, setOrdersLoading] = useState(false);
  const [logs, setLogs] = useState<any[]>([]);
  const [logsLoading, setLogsLoading] = useState(false);
  const [logLevelFilter, setLogLevelFilter] = useState('ALL');
  const [logSearch, setLogSearch] = useState('');
  const [excelImportLoading, setExcelImportLoading] = useState(false);
  const [selectedLogDetails, setSelectedLogDetails] = useState<any | null>(null);
  const [settings, setSettings] = useState({
    siteName: 'Каталог контента UTV Media',
    adminEmail: 'admin@utvmedia.ru',
    telegramBotToken: '',
    telegramChatId: '',
    notificationEmails: 'orders@utv.ru',
    consoleNoise: true,
  });
  const [settingsSaved, setSettingsSaved] = useState(false);
  const [telegramStatus, setTelegramStatus] = useState<string | null>(null);

  const loadLogs = async () => {
    try {
      setLogsLoading(true);
      const params = new URLSearchParams();
      if (logLevelFilter !== 'ALL') params.append('level', logLevelFilter);
      if (logSearch) params.append('search', logSearch);
      const res = await fetch(`/api/admin/logs?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setLogs(data.logs || []);
      }
    } catch (e) {
      console.error('Ошибка загрузки логов:', e);
    } finally {
      setLogsLoading(false);
    }
  };

  const clearLogs = async () => {
    if (!confirm('Вы действительно хотите очистить журнал аудита?')) return;
    try {
      const res = await fetch('/api/admin/logs', { method: 'DELETE' });
      if (res.ok) {
        setLogs([]);
      }
    } catch (e) {
      console.error('Ошибка очистки логов:', e);
    }
  };

  const handleExportExcel = () => {
    window.open('/api/admin/excel', '_blank');
  };

  const handleImportExcel = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setExcelImportLoading(true);
    const formData = new FormData();
    formData.append('file', file);
    try {
      const res = await fetch('/api/admin/excel', { method: 'POST', body: formData });
      const data = await res.json();
      if (res.ok) {
        alert(`Каталог успешно обновлен из Excel! Обработано позиций: ${data.importedCount}`);
        loadMovies();
        loadLogs();
      } else {
        alert(data.error || 'Ошибка импорта Excel');
      }
    } catch (err: any) {
      alert('Ошибка загрузки файла: ' + err.message);
    } finally {
      setExcelImportLoading(false);
      e.target.value = '';
    }
  };

  const loadSettings = async () => {
    try {
      const res = await fetch('/api/settings');
      if (res.ok) {
        const data = await res.json();
        if (data.settings) setSettings(data.settings);
      }
    } catch (e) {
      console.error('Ошибка загрузки настроек:', e);
    }
  };

  const saveSettings = async () => {
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });
      if (res.ok) {
        setSettingsSaved(true);
        setTimeout(() => setSettingsSaved(false), 3000);
      }
    } catch (e) {
      console.error('Ошибка сохранения настроек:', e);
    }
  };

  const testTelegram = async () => {
    setTelegramStatus('Отправка теста...');
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'test-telegram',
          telegramBotToken: settings.telegramBotToken,
          telegramChatId: settings.telegramChatId,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setTelegramStatus('✅ Тестовое сообщение успешно отправлено!');
      } else {
        setTelegramStatus(`❌ ${data.error || 'Ошибка отправки'}`);
      }
    } catch (e: any) {
      setTelegramStatus(`❌ Ошибка: ${e.message}`);
    }
    setTimeout(() => setTelegramStatus(null), 5000);
  };

  // Редактирование
  const [isEditing, setIsEditing] = useState(false);
  const [currentMovie, setCurrentMovie] = useState<MovieItem | null>(null);
  const [tagInput, setTagInput] = useState('');

  // Фильтры таблицы
  const [searchQuery, setSearchQuery] = useState('');
  const [qualityFilter, setQualityFilter] = useState('Все');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 7;

  const loadOrders = async () => {
    try {
      setOrdersLoading(true);
      const res = await fetch('/api/orders');
      if (res.ok) {
        const data = await res.json();
        setOrders(data.orders || []);
      }
    } catch (e) {
      console.error('Ошибка загрузки заказов:', e);
    } finally {
      setOrdersLoading(false);
    }
  };

  const updateOrderStatus = async (orderId: string, status: string) => {
    try {
      const res = await fetch('/api/orders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId, status }),
      });
      if (res.ok) {
        setOrders((prev) =>
          prev.map((o) => (o.id === orderId ? { ...o, status } : o))
        );
      }
    } catch (e) {
      console.error('Ошибка смены статуса заказа:', e);
    }
  };

  const loadMovies = async () => {
    try {
      const res = await fetch('/api/movies');
      const data = await res.json();
      if (data.movies) {
        const formatted: MovieItem[] = data.movies.map((m: any, idx: number) => {
          const rawCat = m.category || m.categoryId || 'Природа';
          const catRu = normalizeToRussianCategory(rawCat);
          const catSlug = getCategorySlug(rawCat);

          return {
            id: String(m.id || idx + 1),
            title: typeof m.title === 'object' ? (m.title.ru || m.title.en) : (m.title || 'Без названия'),
            description: typeof m.description === 'object' ? (m.description.ru || '') : (m.description || ''),
            category: catRu,
            categoryId: catSlug,
            year: Number(m.year || m.yearFrom) || 2024,
            quality: Array.isArray(m.qualities) ? m.qualities[0] : (Array.isArray(m.quality) ? m.quality[0] : (m.quality || 'Full HD')),
            duration: typeof m.duration === 'string' ? m.duration : `${m.episodeDuration?.max || 30} мин`,
            status: m.status === 'Черновик' ? 'Черновик' : 'Опубликован',
            poster: m.poster || m.image || '',
            trailerUrl: m.trailerUrl || (typeof m.trailer === 'string' ? m.trailer : m.trailer?.url) || '',
            stills: Array.isArray(m.stills) ? m.stills : [],
            tags: Array.isArray(m.tags) ? m.tags : [],
            country: Array.isArray(m.countries) ? m.countries[0] : (m.country || 'Россия'),
            ageRating: m.ageRating || '12+',
            audioLang: Array.isArray(m.languages) ? m.languages[0] : (m.audioLang || 'Русский'),
            territory: m.territory || m.distributionTerritory || 'Весь мир',
            rightsPeriod: m.rightsPeriod || 'До 31.12.2028',
            views: m.views || 0,
          };
        });
        setMovies(formatted);
      }
    } catch (e) {
      console.error('Ошибка загрузки:', e);
    }
  };

  useEffect(() => {
    loadMovies();
    loadOrders();
    loadSettings();
    loadLogs();
  }, []);

  useEffect(() => {
    if (tab === 'logs') {
      loadLogs();
    }
  }, [tab, logLevelFilter]);

  // Сохраняем только изменённую карточку — иначе удалённые в БД записи создавались бы заново
  const saveMovie = async (movie: MovieItem, updatedList: MovieItem[]) => {
    setMovies(updatedList);
    try {
      const res = await fetch('/api/movies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(movie),
      });
      if (!res.ok) throw new Error();
    } catch {
      alert('Ошибка при сохранении базы данных');
      loadMovies();
    }
  };


  // 10 русских карточек категорий с автоподбором реального постера из фильмов
  const categoryCards = useMemo(() => {
    return CATEGORY_MAP.map((item) => {
      const catMovies = movies.filter((m) => m.category === item.ru);
      const filmWithPoster = catMovies.find((m) => m.poster && m.poster.trim() !== '');
      return {
        name: item.ru,
        slug: item.slug,
        count: catMovies.length,
        img: filmWithPoster ? filmWithPoster.poster : '/placeholder.png',
      };
    });
  }, [movies]);

  // Фильтрация списка фильмов
  const displayedMovies = useMemo(() => {
    return movies.filter((m) => {
      const matchCat = selectedCategory ? m.category === selectedCategory : true;
      const matchSearch = m.title.toLowerCase().includes(searchQuery.toLowerCase());
      const matchQuality = qualityFilter === 'Все' ? true : m.quality === qualityFilter;
      return matchCat && matchSearch && matchQuality;
    });
  }, [movies, selectedCategory, searchQuery, qualityFilter]);

  const totalPages = Math.ceil(displayedMovies.length / itemsPerPage) || 1;
  const paginatedMovies = displayedMovies.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const handleStartCreate = () => {
    setCurrentMovie({
      id: Date.now().toString(),
      title: '',
      description: '',
      category: selectedCategory || 'Природа',
      categoryId: getCategorySlug(selectedCategory || 'Природа'),
      year: 2024,
      quality: '4K HDR',
      duration: '1 ч 30 мин',
      status: 'Опубликован',
      poster: '',
      trailerUrl: '',
      stills: [],
      tags: ['Документальный'],
      country: 'Россия',
      ageRating: '12+',
      audioLang: 'Русский',
      territory: 'СНГ, страны Балтии',
      rightsPeriod: 'До 31.12.2028',
      views: 0,
    });
    setIsEditing(true);
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentMovie || !currentMovie.title.trim()) {
      alert('Введите название тайтла');
      return;
    }

    const catRu = normalizeToRussianCategory(currentMovie.category);
    const movieToSave = {
      ...currentMovie,
      category: catRu,
      categoryId: getCategorySlug(catRu),
    };

    const exists = movies.some((m) => m.id === movieToSave.id);
    const updated = exists
      ? movies.map((m) => (m.id === movieToSave.id ? movieToSave : m))
      : [movieToSave, ...movies];

    saveMovie(movieToSave, updated);
    setIsEditing(false);
    setCurrentMovie(null);
  };

  const handleDeleteMovie = (id: string) => {
    if (confirm('Удалить этот тайтл из каталога?')) {
      setMovies(movies.filter((m) => m.id !== id));
      fetch(`/api/movies?id=${encodeURIComponent(id)}`, { method: 'DELETE' }).catch(() =>
        alert('Ошибка при удалении')
      );
    }
  };

  // Загружает изображение и обновляет только выбранное поле текущего тайтла.
  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>, field: 'poster' | 'still'): Promise<void> => {
    const file = e.target.files?.[0];
    if (!file || !currentMovie) return;

    e.target.value = '';
    if (field === 'poster' && file.size > POSTER_LIMITS.maxBytes) {
      alert(POSTER_SIZE_ERROR);
      return;
    }

    const movieId = currentMovie.id;
    const formData = new FormData();
    formData.append('file', file);
    formData.append('kind', field);

    try {
      const res = await fetch('/api/upload', { method: 'POST', body: formData });
      const data = await res.json().catch(() => null);
      if (!res.ok || typeof data?.url !== 'string') {
        alert(typeof data?.error === 'string' ? data.error : 'Не удалось загрузить файл');
        return;
      }

      const url = data.url;
      setCurrentMovie((movie) => {
        if (!movie || movie.id !== movieId) return movie;
        if (field === 'poster') return { ...movie, poster: url };
        return { ...movie, stills: [...movie.stills, url] };
      });
    } catch {
      alert('Не удалось загрузить файл');
    }
  };

  // Удаление кадра из списка
  const handleRemoveStill = (indexToRemove: number) => {
    if (!currentMovie) return;
    setCurrentMovie({
      ...currentMovie,
      stills: currentMovie.stills.filter((_, idx) => idx !== indexToRemove),
    });
  };

  return (
    <div className={styles.groupLayout}>
      {/* ЛЕВЫЙ САЙДБАР */}
      <aside className={styles.sidebar}>
        <div>
          <div className={styles.groupLayout2}>
            <div className={styles.groupLayout3}>
              <svg className={styles.icon} viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
            </div>
            <div>
              <div className={styles.emphasis}>UTV Media</div>
              <div className={styles.emphasis2}>Панель управления</div>
            </div>
          </div>

          <nav className={styles.navigation}>
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setTab(item.id as Tab);
                    setIsEditing(false);
                    if (item.id === 'movies') setSelectedCategory(null);
                  }}
                  className={`${styles.button} ${isActive ? styles.buttonActive : styles.buttonDefault}`}
                >
                  <div className={styles.groupLayout4}>
                    <Icon size={18} className={isActive ? styles.iconActive : styles.iconDefault} />
                    <span>{item.label}</span>
                  </div>
                  {isActive && <span className={styles.pill} />}
                </button>
              );
            })}
          </nav>
        </div>

        <div className={styles.content}>
          <div>Вошли как: <span className={styles.content2}>admin@utv.ru</span></div>
          <Link href="/ru" className={styles.link}>
            Выйти на витрину сайта →
          </Link>
        </div>
      </aside>

      {/* ОСНОВНАЯ ОБЛАСТЬ */}
      <main className={styles.main}>
        <header className={styles.header}>
          <div>
            {isEditing ? (
              <div className={styles.content3}>
                Тайтлы &gt; <span className={styles.iconActive}>Редактирование</span>
              </div>
            ) : selectedCategory ? (
              <div className={styles.content3}>
                Категории &gt; <span className={styles.iconActive}>{selectedCategory}</span>
              </div>
            ) : (
              <h1 className={styles.title}>
                {tab === 'dashboard' && 'Добро пожаловать, Администратор'}
                {tab === 'categories' && 'Управление категориями'}
                {tab === 'movies' && 'Управление тайтлами'}
                {tab === 'orders' && 'Управление заказами'}
                {tab === 'users' && 'Управление пользователями'}
                {tab === 'settings' && 'Настройки системы'}
              </h1>
            )}
            <p className={styles.description}>
              {isEditing
                ? currentMovie?.title || 'Новый тайтл'
                : tab === 'categories'
                ? `Каталог содержит ${categoryCards.length} основных медиа-направлений`
                : 'Панель управления каталогом контента UTV Media'}
            </p>
          </div>

          <div className={styles.groupLayout5}>
            <div className={styles.groupLayout6}>
              <span className={styles.content4}>RU</span>
              <span className={styles.content5}>EN</span>
            </div>
            <div className={styles.groupLayout7}>
              <div className={styles.pill2}>{userInitials}</div>
              <div>
                <div className={styles.emphasis3}>{userName}</div>
                <div className={styles.content6}>{user?.position || 'Администратор'}</div>
              </div>
            </div>
          </div>
        </header>

        <div className={styles.container}>
          {/* 1. ДАШБОРД */}
          {!isEditing && tab === 'dashboard' && (
            <div className={styles.grid}>
              <div className={styles.groupLayout8}>
                <div>
                  <div className={styles.groupLayout9}>
                    <h2 className={styles.sectionTitle}>Последние заказы</h2>
                    <button onClick={() => setTab('orders')} className={styles.button2}>
                      Все заказы
                    </button>
                  </div>
                  {orders.length === 0 ? (
                    <div className={styles.content7}>
                      Пока нет оформленных заказов
                    </div>
                  ) : (
                    <div className={styles.stack}>
                      {orders.slice(0, 5).map((ord) => (
                        <div key={ord.id} className={styles.groupLayout10}>
                          <div className={styles.content8}>
                            <div className={styles.groupLayout11}>
                              <span className={styles.emphasis4}>{ord.id}</span>
                              <span className={`${styles.pill3} ${ord.status === 'new' ? styles.itemActive :
                                ord.status === 'processing' ? styles.itemDefaultActive :
                                ord.status === 'completed' ? styles.itemDefaultDefaultActive :
                                styles.itemDefaultDefaultDefault}`}>
                                {ord.status === 'new' ? 'Новый' : ord.status === 'processing' ? 'В обработке' : ord.status === 'completed' ? 'Выполнен' : 'Отменен'}
                              </span>
                            </div>
                            <p className={styles.description2}>{ord.fullName} · {ord.phone}</p>
                            <p className={styles.content6}>{ord.items?.length || 0} тайтлов · {new Date(ord.createdAt).toLocaleDateString('ru-RU')}</p>
                          </div>
                          <button
                            onClick={() => setTab('orders')}
                            className={styles.button3}
                          >
                            Подробнее
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className={styles.content9}>
                <h2 className={styles.sectionTitle2}>Популярные тайтлы</h2>
                <div className={styles.stack2}>
                  {movies.slice(0, 6).map((m) => (
                    <div
                      key={m.id}
                      onClick={() => {
                        setCurrentMovie({ ...m });
                        setIsEditing(true);
                      }}
                      className={styles.groupLayout12 + " " + styles.group}
                      title="Нажмите, чтобы редактировать тайтл"
                    >
                      <div className={styles.content10}>
                        {m.poster ? (
                          <img src={m.poster} alt="" className={styles.image} />
                        ) : null}
                      </div>
                      <div className={styles.content8}>
                        <div className={styles.truncated}>
                          {m.title}
                        </div>
                        <div className={styles.content6}>{m.quality} · {m.year}</div>
                      </div>
                      <Pencil size={13} className={styles.pencil} />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 2. КАТЕГОРИИ */}
          {!isEditing && tab === 'categories' && !selectedCategory && (
            <div className={styles.grid2}>
              {categoryCards.map((cat, i) => (
                <div
                  key={i}
                  onClick={() => setSelectedCategory(cat.name)}
                  className={styles.content11 + " " + styles.group}
                >
                  <div className={styles.content12}>
                    <img
                      src={cat.img}
                      alt={cat.name}
                      className={styles.image2}
                    />
                  </div>
                  <div className={styles.groupLayout13}>
                    <div>
                      <h3 className={styles.sectionTitle}>{cat.name}</h3>
                      <span className={styles.content13}>
                        {formatCount(cat.count)}
                      </span>
                    </div>
                    <span className={styles.emphasis5}>
                      Открыть →
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* 3. ТАБЛИЦА ТАЙТЛОВ */}
          {!isEditing && (tab === 'movies' || selectedCategory) && (
            <div className={styles.stack3}>
              <div className={styles.groupLayout14}>
                <div className={styles.groupLayout4}>
                  {selectedCategory && (
                    <button
                      onClick={() => setSelectedCategory(null)}
                      className={styles.button4}
                    >
                      <ArrowLeft size={14} />
                      <span>Назад к категориям</span>
                    </button>
                  )}
                  <h2 className={styles.sectionTitle3}>
                    {selectedCategory ? `Категория: ${selectedCategory}` : 'Все тайтлы'}
                  </h2>
                </div>
                <div className={styles.groupLayout11}>
                  <button
                    type="button"
                    onClick={handleExportExcel}
                    className={styles.button5}
                    title="Скачать весь каталог в виде Excel таблицы (.xlsx)"
                  >
                    <Download size={14} />
                    <span>Экспорт Excel</span>
                  </button>

                  <label
                    className={styles.label}
                    title="Загрузить обновленный Excel каталог"
                  >
                    <Upload size={14} />
                    <span>{excelImportLoading ? 'Импорт...' : 'Импорт Excel'}</span>
                    <input
                      type="file"
                      accept=".xlsx,.xls"
                      onChange={handleImportExcel}
                      disabled={excelImportLoading}
                      className={styles.input}
                    />
                  </label>

                  <button
                    onClick={handleStartCreate}
                    className={styles.button6}
                  >
                    <Plus size={15} />
                    <span>Добавить тайтл</span>
                  </button>
                </div>
              </div>

              <div className={styles.groupLayout15}>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Поиск по названию..."
                  className={styles.input2}
                />
                <select
                  value={qualityFilter}
                  onChange={(e) => setQualityFilter(e.target.value)}
                  className={styles.select}
                >
                  <option value="Все">Качество: Все</option>
                  <option value="4K HDR">4K HDR</option>
                  <option value="Full HD">Full HD</option>
                </select>
              </div>

              <div className={styles.content14}>
                <table className={styles.table}>
                  <thead>
                    <tr className={styles.tableRow}>
                      <th className={styles.tableHeading}>Название</th>
                      <th className={styles.tableHeading2}>Год</th>
                      <th className={styles.tableHeading2}>Качество</th>
                      <th className={styles.tableHeading2}>Длительность</th>
                      <th className={styles.tableHeading2}>Статус</th>
                      <th className={styles.tableHeading3}>Действия</th>
                    </tr>
                  </thead>
                  <tbody className={styles.tbody}>
                    {paginatedMovies.map((m) => (
                      <tr key={m.id} className={styles.tableRow2}>
                        <td className={styles.tableCell}>
                          <div className={styles.content15}>
                            {m.poster ? <img src={m.poster} alt="" className={styles.image3} /> : null}
                          </div>
                          <span>{m.title}</span>
                        </td>
                        <td className={styles.tableCell2}>{m.year}</td>
                        <td className={styles.tableCell3}>{m.quality}</td>
                        <td className={styles.tableCell2}>{m.duration}</td>
                        <td className={styles.tableHeading2}>
                          <span
                            className={`${styles.emphasis6} ${m.status === 'Опубликован' ? styles.itemActive2 : styles.itemDefault}`}
                          >
                            {m.status}
                          </span>
                        </td>
                        <td className={styles.tableCell4}>
                          <button
                            onClick={() => {
                              setCurrentMovie({ ...m });
                              setIsEditing(true);
                            }}
                            className={styles.button7}
                            title="Редактировать"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            onClick={() => handleDeleteMovie(m.id)}
                            className={styles.button8}
                            title="Удалить"
                          >
                            <Trash2 size={15} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {totalPages > 1 && (
                  <div className={styles.groupLayout16}>
                    <button
                      disabled={currentPage === 1}
                      onClick={() => setCurrentPage((p) => p - 1)}
                      className={styles.button9}
                    >
                      Назад
                    </button>
                    <span className={styles.content16}>Стр. {currentPage} из {totalPages}</span>
                    <button
                      disabled={currentPage === totalPages}
                      onClick={() => setCurrentPage((p) => p + 1)}
                      className={styles.button9}
                    >
                      Вперед
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 4. ФОРМА РЕДАКТИРОВАНИЯ ТАЙТЛА */}
          {isEditing && currentMovie && (
            <form onSubmit={handleSaveForm} className={styles.form}>
              <div className={styles.grid}>
                <div className={styles.stack4}>
                  <div>
                    <label className={styles.label2}>Название тайтла</label>
                    <input
                      type="text"
                      value={currentMovie.title}
                      onChange={(e) => setCurrentMovie({ ...currentMovie, title: e.target.value })}
                      className={styles.input3}
                      required
                    />
                  </div>

                  <div>
                    <label className={styles.label2}>Описание</label>
                    <textarea
                      rows={4}
                      value={currentMovie.description}
                      onChange={(e) => setCurrentMovie({ ...currentMovie, description: e.target.value })}
                      className={styles.input3}
                    />
                  </div>

                  <div>
                    <label className={styles.label2}>Категория</label>
                    <select
                      value={currentMovie.category}
                      onChange={(e) => setCurrentMovie({ ...currentMovie, category: e.target.value })}
                      className={styles.input3}
                    >
                      {CATEGORY_MAP.map((c) => (
                        <option key={c.slug} value={c.ru}>{c.ru}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className={styles.label2}>Теги</label>
                    <div className={styles.groupLayout17}>
                      {currentMovie.tags.map((t, idx) => (
                        <span key={idx} className={styles.groupLayout18}>
                          {t}
                          <button
                            type="button"
                            onClick={() => setCurrentMovie({ ...currentMovie, tags: currentMovie.tags.filter((_, i) => i !== idx) })}
                            className={styles.button10}
                          >
                            ×
                          </button>
                        </span>
                      ))}
                      <div className={styles.groupLayout19}>
                        <input
                          type="text"
                          value={tagInput}
                          onChange={(e) => setTagInput(e.target.value)}
                          placeholder="+ Добавить..."
                          className={styles.input4}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (tagInput.trim()) {
                              setCurrentMovie({ ...currentMovie, tags: [...currentMovie.tags, tagInput.trim()] });
                              setTagInput('');
                            }
                          }}
                          className={styles.button11}
                        >
                          Ок
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                <div className={styles.stack3}>
                  <div className={styles.content9}>
                    <label className={styles.label2}>Постер</label>
                    <div className={styles.content17}>
                      {currentMovie.poster ? (
                        <div className={styles.content18}>
                          <img src={currentMovie.poster} alt="" className={styles.image3} />
                          <label className={styles.label3}>
                            Заменить
                            <input type="file" accept="image/*" aria-describedby="poster-upload-hint" onChange={(e) => handleFileUpload(e, 'poster')} className={styles.input} />
                          </label>
                        </div>
                      ) : (
                        <label className={styles.label4}>
                          Нажмите для загрузки
                          <input type="file" accept="image/*" aria-describedby="poster-upload-hint" onChange={(e) => handleFileUpload(e, 'poster')} className={styles.input} />
                        </label>
                      )}
                    </div>
                    <p id="poster-upload-hint" className={styles.description7}>
                      Рекомендуемый размер — 1280 × 720 px (16:9).
                      Максимум — {POSTER_LIMITS.maxWidth} × {POSTER_LIMITS.maxHeight} px и {POSTER_LIMITS.megabytes} МБ.
                    </p>
                  </div>

                  <div className={styles.content9}>
                    <label className={styles.label2}>Ссылка на трейлер (URL)</label>
                    <input
                      type="url"
                      value={currentMovie.trailerUrl}
                      onChange={(e) => setCurrentMovie({ ...currentMovie, trailerUrl: e.target.value })}
                      placeholder="https://..."
                      className={styles.input5}
                    />
                  </div>

                  {/* КАДРЫ ИЗ ТАЙТЛА С КНОПКОЙ УДАЛЕНИЯ */}
                  <div className={styles.content9}>
                    <label className={styles.label2}>Кадры из тайтла</label>
                    <div className={styles.grid3}>
                      {currentMovie.stills.map((st, idx) => (
                        <div key={idx} className={styles.content19 + " " + styles.group}>
                          <img src={st} alt="" className={styles.image3} />
                          <button
                            type="button"
                            onClick={() => handleRemoveStill(idx)}
                            className={styles.button12}
                            title="Удалить кадр"
                          >
                            <X size={11} />
                          </button>
                        </div>
                      ))}
                      <label className={styles.label5}>
                        +
                        <input type="file" accept="image/*" onChange={(e) => handleFileUpload(e, 'still')} className={styles.input} />
                      </label>
                    </div>
                  </div>
                </div>
              </div>

              <div className={styles.content9}>
                <h3 className={styles.heading}>Дополнительные метаданные</h3>
                <div className={styles.grid4}>
                  <div>
                    <label className={styles.label6}>Год выпуска</label>
                    <input
                      type="number"
                      value={currentMovie.year}
                      onChange={(e) => setCurrentMovie({ ...currentMovie, year: Number(e.target.value) })}
                      className={styles.input6}
                    />
                  </div>
                  <div>
                    <label className={styles.label6}>Длительность</label>
                    <input
                      type="text"
                      value={currentMovie.duration}
                      onChange={(e) => setCurrentMovie({ ...currentMovie, duration: e.target.value })}
                      className={styles.input6}
                    />
                  </div>
                  <div>
                    <label className={styles.label6}>Страна производства</label>
                    <input
                      type="text"
                      value={currentMovie.country}
                      onChange={(e) => setCurrentMovie({ ...currentMovie, country: e.target.value })}
                      className={styles.input6}
                    />
                  </div>
                  <div>
                    <label className={styles.label6}>Возрастной рейтинг</label>
                    <input
                      type="text"
                      value={currentMovie.ageRating}
                      onChange={(e) => setCurrentMovie({ ...currentMovie, ageRating: e.target.value })}
                      className={styles.input6}
                    />
                  </div>
                  <div>
                    <label className={styles.label6}>Язык аудиодорожки</label>
                    <input
                      type="text"
                      value={currentMovie.audioLang}
                      onChange={(e) => setCurrentMovie({ ...currentMovie, audioLang: e.target.value })}
                      className={styles.input6}
                    />
                  </div>
                  <div>
                    <label className={styles.label6}>Территория распространения</label>
                    <input
                      type="text"
                      value={currentMovie.territory}
                      onChange={(e) => setCurrentMovie({ ...currentMovie, territory: e.target.value })}
                      className={styles.input6}
                    />
                  </div>
                  <div>
                    <label className={styles.label6}>Максимальное качество</label>
                    <select
                      value={currentMovie.quality}
                      onChange={(e) => setCurrentMovie({ ...currentMovie, quality: e.target.value })}
                      className={styles.input6}
                    >
                      <option value="4K HDR">4K HDR</option>
                      <option value="Full HD">Full HD</option>
                    </select>
                  </div>
                  <div>
                    <label className={styles.label6}>Период действия прав</label>
                    <input
                      type="text"
                      value={currentMovie.rightsPeriod}
                      onChange={(e) => setCurrentMovie({ ...currentMovie, rightsPeriod: e.target.value })}
                      className={styles.input6}
                    />
                  </div>
                </div>

                <div className={styles.groupLayout20}>
                  <button type="submit" className={styles.button13}>
                    Сохранить изменения
                  </button>
                  <button type="button" onClick={() => setIsEditing(false)} className={styles.button14}>
                    Отмена
                  </button>
                </div>
              </div>
            </form>
          )}

          {!isEditing && tab === 'orders' && (
            <div className={styles.stack3}>
              <div className={styles.groupLayout14}>
                <div>
                  <h2 className={styles.title}>Заказы клиентов</h2>
                  <p className={styles.description}>Всего заявок: {orders.length}</p>
                </div>
                <button
                  onClick={loadOrders}
                  className={styles.button15}
                >
                  Обновить список
                </button>
              </div>

              {orders.length === 0 ? (
                <div className={styles.content20}>
                  <div className={styles.groupLayout21}>
                    <ShoppingCart size={22} />
                  </div>
                  <h3 className={styles.sectionTitle}>Заказов пока нет</h3>
                  <p className={styles.description3}>
                    Когда клиенты оформят заявку на получение медиа-контента из витрины, заказ появится здесь.
                  </p>
                </div>
              ) : (
                <div className={styles.stack5}>
                  {orders.map((ord) => (
                    <div key={ord.id} className={styles.stack6}>
                      <div className={styles.groupLayout22}>
                        <div className={styles.groupLayout4}>
                          <span className={styles.emphasis7}>{ord.id}</span>
                          <span className={styles.content16}>
                            {new Date(ord.createdAt).toLocaleString('ru-RU')}
                          </span>
                        </div>
                        <div className={styles.groupLayout11}>
                          <label className={styles.label7}>Статус заявки:</label>
                          <select
                            value={ord.status}
                            onChange={(e) => updateOrderStatus(ord.id, e.target.value)}
                            className={`${styles.select2} ${ord.status === 'new' ? styles.selectActive :
                              ord.status === 'processing' ? styles.selectDefaultActive :
                              ord.status === 'completed' ? styles.selectDefaultDefaultActive :
                              styles.selectDefaultDefaultDefault}`}
                          >
                            <option value="new">Новый</option>
                            <option value="processing">В обработке</option>
                            <option value="completed">Выполнен</option>
                            <option value="cancelled">Отменен</option>
                          </select>
                        </div>
                      </div>

                      <div className={styles.grid5}>
                        <div>
                          <span className={styles.content21}>Заказчик:</span>
                          <span className={styles.emphasis8}>{ord.fullName}</span>
                          {ord.company && <span className={styles.content22}>Компания: {ord.company}</span>}
                        </div>
                        <div>
                          <span className={styles.content21}>Контакты:</span>
                          <a href={`mailto:${ord.email}`} className={styles.link2}>
                            {ord.email}
                          </a>
                          <a href={`tel:${ord.phone}`} className={styles.link3}>
                            {ord.phone}
                          </a>
                        </div>
                        <div>
                          <span className={styles.content21}>Условия:</span>
                          <span className={styles.emphasis9}>Позиций: {ord.items?.length || 0} шт.</span>
                          <span className={styles.content23}>Лицензия по запросу</span>
                        </div>
                      </div>

                      {ord.items && ord.items.length > 0 && (
                        <div className={styles.content24}>
                          <p className={styles.description4}>
                            Выбранный контент ({ord.items.length}):
                          </p>
                          <div className={styles.grid6}>
                            {ord.items.map((item: any, idx: number) => (
                              <div key={idx} className={styles.groupLayout23}>
                                {item.poster && (
                                  <img src={item.poster} alt="" className={styles.image4} />
                                )}
                                <div className={styles.content8}>
                                  <div className={styles.truncated2} title={item.title}>
                                    {item.title}
                                  </div>
                                  <div className={styles.truncated3}>
                                    {item.category || 'Контент'}{item.totalDurationMinutes ? ` · ${item.totalDurationMinutes} мин` : ''}
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 5. ЛОГИ И АУДИТ БЕЗОПАСНОСТИ */}
          {!isEditing && tab === 'logs' && (
            <div className={styles.stack3}>
              <div className={styles.groupLayout24}>
                <div>
                  <h2 className={styles.sectionTitle4}>
                    <Shield size={20} className={styles.iconActive} />
                    Журнал аудита и логирования
                  </h2>
                  <p className={styles.description}>
                    Фиксация действий администраторов, входов, заказов и изменений каталога
                  </p>
                </div>
                <div className={styles.groupLayout11}>
                  <button
                    type="button"
                    onClick={loadLogs}
                    className={styles.button16}
                  >
                    <RefreshCw size={13} className={logsLoading ? styles.spinning : ''} />
                    <span>Обновить</span>
                  </button>
                  <button
                    type="button"
                    onClick={clearLogs}
                    className={styles.button17}
                  >
                    <Trash2 size={13} />
                    <span>Очистить журнал</span>
                  </button>
                </div>
              </div>

              {/* Фильтры и поиск логов */}
              <div className={styles.groupLayout25}>
                <div className={styles.groupLayout11}>
                  {(['ALL', 'INFO', 'SECURITY', 'WARN', 'ERROR'] as const).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setLogLevelFilter(lvl)}
                      className={`${styles.button18} ${logLevelFilter === lvl
                          ? styles.buttonActive2
                          : styles.buttonDefault2}`}
                    >
                      {lvl === 'ALL' ? 'Все уровни' : lvl === 'SECURITY' ? 'Безопасность' : lvl}
                    </button>
                  ))}
                </div>

                <div className={styles.groupLayout26}>
                  <input
                    type="text"
                    placeholder="Поиск по действию, email или деталям..."
                    value={logSearch}
                    onChange={(e) => setLogSearch(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && loadLogs()}
                    className={styles.input7}
                  />
                  <button
                    type="button"
                    onClick={loadLogs}
                    className={styles.button19}
                  >
                    Найти
                  </button>
                </div>
              </div>

              {/* Таблица записей журнала */}
              <div className={styles.content14}>
                {logs.length === 0 ? (
                  <div className={styles.content25}>
                    {logsLoading ? 'Загрузка журнала...' : 'В журнале аудита пока нет записей.'}
                  </div>
                ) : (
                  <div className={styles.tableScroll}>
                    <table className={styles.table2}>
                      <thead>
                        <tr className={styles.tableRow3}>
                          <th className={styles.tableHeading4}>Время</th>
                          <th className={styles.tableHeading5}>Уровень</th>
                          <th className={styles.tableHeading4}>Действие</th>
                          <th className={styles.tableHeading4}>Инициатор / IP</th>
                          <th className={styles.tableHeading4}>Детали события</th>
                        </tr>
                      </thead>
                      <tbody className={styles.tbody}>
                        {logs.map((log, idx) => (
                          <tr key={log.id || idx} className={styles.tableRow4}>
                            <td className={styles.tableCell5}>
                              {new Date(log.timestamp).toLocaleString('ru-RU')}
                            </td>
                            <td className={styles.tableCell6}>
                              <span
                                className={`${styles.pill4} ${log.level === 'SECURITY'
                                    ? styles.itemActive3
                                    : log.level === 'ERROR'
                                    ? styles.itemDefaultActive2
                                    : log.level === 'WARN'
                                    ? styles.itemDefaultDefaultActive2
                                    : styles.itemDefaultDefaultDefault2}`}
                              >
                                {log.level}
                              </span>
                            </td>
                            <td className={styles.tableCell7}>
                              {log.action}
                            </td>
                            <td className={styles.tableCell8}>
                              <div className={styles.emphasis10}>{log.actor || 'SYSTEM'}</div>
                              {log.ip && <div className={styles.content26}>{log.ip}</div>}
                            </td>
                            <td className={styles.tableCell9}>
                              <pre className={styles.pre}>
                                {typeof log.details === 'object'
                                  ? JSON.stringify(log.details, null, 2)
                                  : log.details || '—'}
                              </pre>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 6. УПРАВЛЕНИЕ ПОЛЬЗОВАТЕЛЯМИ */}
          {!isEditing && tab === 'users' && (
            <div className={styles.content20}>
              <div className={styles.groupLayout21}>
                <Users size={22} />
              </div>
              <h3 className={styles.sectionTitle}>Пользователей пока нет</h3>
              <p className={styles.description3}>
                Здесь будут отображаться зарегистрированные аккаунты, их контактные данные и роли доступа.
              </p>
            </div>
          )}

          {/* 7. НАСТРОЙКИ СИСТЕМЫ */}
          {!isEditing && tab === 'settings' && (
            <div className={styles.stack7}>
              <div className={styles.groupLayout14}>
                <div>
                  <h2 className={styles.title}>Настройки уведомлений и платформы</h2>
                  <p className={styles.description}>Укажите параметры Telegram и Email для получения новых заявок с сайта</p>
                </div>
                {settingsSaved && (
                  <span className={styles.emphasis11}>
                    ✅ Настройки сохранены!
                  </span>
                )}
              </div>

              <div className={styles.grid7}>
                {/* Telegram Bot */}
                <div className={styles.stack8}>
                  <div className={styles.groupLayout27}>
                    <h3 className={styles.heading2}>
                      <span className={styles.groupLayout28}>TG</span>
                      Уведомления в Telegram
                    </h3>
                  </div>

                  <div>
                    <label className={styles.label6}>Telegram Bot Token</label>
                    <input
                      type="text"
                      placeholder="123456789:ABCdefGHIjklMNOpqrsTUVwxyz"
                      value={settings.telegramBotToken}
                      onChange={(e) => setSettings({ ...settings, telegramBotToken: e.target.value })}
                      className={styles.input8}
                    />
                    <p className={styles.description5}>Токен бота, созданного через @BotFather в Telegram</p>
                  </div>

                  <div>
                    <label className={styles.label6}>Telegram Chat ID (Ваш ID или ID группы)</label>
                    <input
                      type="text"
                      placeholder="123456789 или -100123456789"
                      value={settings.telegramChatId}
                      onChange={(e) => setSettings({ ...settings, telegramChatId: e.target.value })}
                      className={styles.input8}
                    />
                    <p className={styles.description5}>ID можно узнать через бота @userinfobot</p>
                  </div>

                  <div className={styles.content27}>
                    <button
                      type="button"
                      onClick={testTelegram}
                      className={styles.button20}
                    >
                      Отправить тест в Telegram
                    </button>
                    {telegramStatus && (
                      <p className={styles.description6}>{telegramStatus}</p>
                    )}
                  </div>
                </div>

                {/* Email и Общие настройки */}
                <div className={styles.stack8}>
                  <div className={styles.groupLayout27}>
                    <h3 className={styles.heading2}>
                      <span className={styles.groupLayout29}>@</span>
                      Email и Каталог
                    </h3>
                  </div>

                  <div>
                    <label className={styles.label6}>Название платформы</label>
                    <input
                      type="text"
                      value={settings.siteName}
                      onChange={(e) => setSettings({ ...settings, siteName: e.target.value })}
                      className={styles.input8}
                    />
                  </div>

                  <div>
                    <label className={styles.label6}>Email администратора</label>
                    <input
                      type="email"
                      value={settings.adminEmail}
                      onChange={(e) => setSettings({ ...settings, adminEmail: e.target.value })}
                      className={styles.input8}
                    />
                  </div>

                  <div>
                    <label className={styles.label6}>Получатели копий заявок (Email)</label>
                    <textarea
                      rows={2}
                      value={settings.notificationEmails}
                      onChange={(e) => setSettings({ ...settings, notificationEmails: e.target.value })}
                      className={styles.input8}
                    />
                  </div>
                </div>

                {/* Безопасность и Консольный шум */}
                <div className={styles.stack9}>
                  <div className={styles.groupLayout27}>
                    <h3 className={styles.heading2}>
                      <Shield size={16} className={styles.iconActive} />
                      Безопасность логов и консольный шум
                    </h3>
                  </div>

                  <div className={styles.groupLayout30}>
                    <div className={styles.content28}>
                      <h4 className={styles.emphasis4}>Консольный шум безопасности (Console Noise)</h4>
                      <p className={styles.description7}>
                        Генерирует фоновые энтропийные события в консоли сервера и маскирует реальные действия администратора,
                        защищая логи от перехвата и автоматизированного анализа ботами.
                      </p>
                    </div>
                    <label className={styles.label8}>
                      <input
                        type="checkbox"
                        checked={Boolean(settings.consoleNoise)}
                        onChange={(e) => setSettings({ ...settings, consoleNoise: e.target.checked })}
                        className={styles.input9 + " " + styles.peer}
                      />
                      <div className={styles.pill5 + " " + styles.peer}></div>
                    </label>
                  </div>
                </div>
              </div>

              <div className={styles.groupLayout31}>
                <button
                  type="button"
                  onClick={saveSettings}
                  className={styles.button21}
                >
                  Сохранить настройки
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
