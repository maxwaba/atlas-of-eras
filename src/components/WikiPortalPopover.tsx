import React, {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { ArchivalImageFrame } from './ArchivalImageFrame';
import { useDraggableWindow } from '../hooks/useDraggableWindow';
import {
  WikiRichText,
  encodeWikiSlug,
  normalizeWikiSlug,
  wikiArticleUrl,
} from '../utils/wikiAutoLinker';

/**
 * In-app Wikipedia reader and search.
 *
 * ```tsx
 * const [wiki, setWiki] = useState<{ slug: string; title?: string } | null>(null);
 *
 * <WikiPortalPopover
 *   slug={wiki?.slug ?? null}
 *   title={wiki?.title}
 *   onNavigate={(slug, title) => setWiki({ slug, title })}
 *   onClose={() => setWiki(null)}
 * />
 * ```
 *
 * Changing `slug` while the reader is open adds to its back/forward history.
 * Pass `onNavigate` as shown. Otherwise `slug` goes stale after the reader moves
 * on, and a second click on the link that opened it does nothing.
 * To open the reader with only the search bar, pass `isOpen` with a null slug.
 */
export interface WikiPortalPopoverProps {
  /** Article to open, percent-encoded or not. Null closes the reader. */
  slug: string | null;
  /** Shown while the article loads. */
  title?: string;
  /** Defaults to `slug !== null`. */
  isOpen?: boolean;
  onClose: () => void;
  /** Called when the reader itself moves to another article. */
  onNavigate?: (slug: string, title: string) => void;
}

interface WikiArticle {
  slug: string;
  title: string;
  description: string | null;
  extract: string;
  imageUrl: string | null;
  fallbackImageUrl: string | null;
  isDisambiguation: boolean;
}

interface WikiPreview {
  slug: string;
  title: string;
  description: string | null;
  imageUrl: string | null;
}

interface HistoryEntry {
  slug: string;
  title: string;
}

/* -------------------------------------------------------------------------- */
/* Wikipedia API                                                              */
/* -------------------------------------------------------------------------- */

const API_URL = 'https://en.wikipedia.org/w/api.php';
const SUMMARY_URL = 'https://en.wikipedia.org/api/rest_v1/page/summary/';
const CACHE_LIMIT = 80;
const SEARCH_DEBOUNCE_MS = 220;
const HERO_WIDTH = 960;
const RELATED_LIMIT = 10;

class WikiError extends Error {
  constructor(readonly status: number) {
    super(`Wikipedia returned HTTP ${status}`);
  }
}

/** Least-recently-used cache of requests. Failed requests aren't kept. */
class RequestCache<T> {
  private readonly entries = new Map<string, Promise<T>>();

  get(key: string, load: () => Promise<T>): Promise<T> {
    const cached = this.entries.get(key);
    if (cached) {
      this.entries.delete(key);
      this.entries.set(key, cached);
      return cached;
    }
    const request = load();
    this.entries.set(key, request);
    request.catch(() => {
      if (this.entries.get(key) === request) this.entries.delete(key);
    });
    if (this.entries.size > CACHE_LIMIT) {
      const oldest = this.entries.keys().next().value;
      if (oldest !== undefined) this.entries.delete(oldest);
    }
    return request;
  }
}

const articleCache = new RequestCache<WikiArticle>();
const relatedCache = new RequestCache<WikiPreview[]>();

async function fetchJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new WikiError(response.status);
  return (await response.json()) as T;
}

interface SummaryResponse {
  type?: string;
  title: string;
  titles?: { canonical?: string; normalized?: string };
  description?: string;
  extract?: string;
  thumbnail?: { source: string; width: number };
  originalimage?: { source: string; width: number };
}

/**
 * Wikimedia only serves fixed thumbnail widths, and 960px is one of them. A
 * thumbnail can't be larger than the original, so small images stay as they are.
 */
function heroImage(data: SummaryResponse): string | null {
  const thumb = data.thumbnail?.source;
  const original = data.originalimage;
  if (!thumb) return original?.source ?? null;
  if (original && original.width >= HERO_WIDTH && /\/\d+px-/.test(thumb)) {
    return thumb.replace(/\/\d+px-/, `/${HERO_WIDTH}px-`);
  }
  return thumb;
}

/** Short descriptions sometimes keep the wiki markup for italics. */
const cleanDescription = (text: string | undefined) =>
  text?.replace(/'{2,}/g, '') || null;

function loadArticle(slug: string): Promise<WikiArticle> {
  return articleCache.get(slug, async () => {
    const data = await fetchJson<SummaryResponse>(
      SUMMARY_URL + encodeWikiSlug(slug)
    );
    return {
      slug: normalizeWikiSlug(data.titles?.canonical ?? data.title),
      title: data.titles?.normalized ?? data.title,
      description: cleanDescription(data.description),
      extract: data.extract ?? '',
      imageUrl: heroImage(data),
      fallbackImageUrl: data.thumbnail?.source ?? null,
      isDisambiguation: data.type === 'disambiguation',
    };
  });
}

interface RelatedResponse {
  query?: {
    pages?: {
      title: string;
      index?: number;
      description?: string;
      thumbnail?: { source: string };
    }[];
  };
}

/**
 * Finds similar articles with a `morelike:` search, because Wikipedia retired
 * `/page/related/`. For a disambiguation page, finds the articles it could mean.
 */
function loadRelated(slug: string): Promise<WikiPreview[]> {
  return relatedCache.get(slug, async () => {
    const { title, isDisambiguation } = await loadArticle(slug);
    const params = new URLSearchParams({
      action: 'query',
      generator: 'search',
      gsrsearch: isDisambiguation
        ? title.replace(/ \(disambiguation\)$/, '')
        : `morelike:${title}`,
      gsrlimit: String(RELATED_LIMIT),
      gsrnamespace: '0',
      prop: 'pageimages|description',
      piprop: 'thumbnail',
      pithumbsize: '250',
      pilimit: String(RELATED_LIMIT),
      format: 'json',
      formatversion: '2',
      origin: '*',
    });
    const data = await fetchJson<RelatedResponse>(`${API_URL}?${params}`);
    return [...(data.query?.pages ?? [])]
      .sort((a, b) => (a.index ?? 0) - (b.index ?? 0))
      .map((page) => ({
        slug: normalizeWikiSlug(page.title),
        title: page.title,
        description: cleanDescription(page.description),
        imageUrl: page.thumbnail?.source ?? null,
      }));
  });
}

async function searchTitles(
  query: string,
  signal: AbortSignal
): Promise<HistoryEntry[]> {
  const params = new URLSearchParams({
    action: 'opensearch',
    search: query,
    limit: '8',
    namespace: '0',
    format: 'json',
    origin: '*',
  });
  const [, titles] = await fetchJson<[string, string[]]>(
    `${API_URL}?${params}`,
    signal
  );
  return titles.map((title) => ({ slug: normalizeWikiSlug(title), title }));
}

const slugToTitle = (slug: string) => normalizeWikiSlug(slug).replace(/_/g, ' ');

/* -------------------------------------------------------------------------- */
/* Search bar                                                                 */
/* -------------------------------------------------------------------------- */

const WikiSearchBar: React.FC<{
  autoFocus: boolean;
  onOpen: (slug: string, title: string) => void;
}> = ({ autoFocus, onOpen }) => {
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<HistoryEntry[]>([]);
  const [status, setStatus] = useState<'idle' | 'loading' | 'done' | 'error'>(
    'idle'
  );
  const [highlighted, setHighlighted] = useState(-1);
  const [isListOpen, setIsListOpen] = useState(false);
  const trimmed = query.trim();

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  useEffect(() => {
    setHighlighted(-1);
    if (trimmed.length < 2) {
      setResults([]);
      setStatus('idle');
      return;
    }
    setStatus('loading');
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      searchTitles(trimmed, controller.signal).then(
        (found) => {
          if (controller.signal.aborted) return;
          setResults(found);
          setStatus('done');
        },
        () => {
          if (controller.signal.aborted) return;
          setResults([]);
          setStatus('error');
        }
      );
    }, SEARCH_DEBOUNCE_MS);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [trimmed]);

  const open = (entry: HistoryEntry) => {
    setQuery('');
    setIsListOpen(false);
    inputRef.current?.blur();
    onOpen(entry.slug, entry.title);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setQuery('');
      setIsListOpen(false);
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (results.length === 0) return;
      const step = e.key === 'ArrowDown' ? 1 : -1;
      setHighlighted((i) =>
        i < 0 && step < 0
          ? results.length - 1
          : (i + step + results.length) % results.length
      );
    } else if (e.key === 'Enter' && trimmed) {
      e.preventDefault();
      const picked = results[highlighted] ?? results[0];
      open(picked ?? { slug: normalizeWikiSlug(trimmed), title: trimmed });
    }
  };

  const showList = isListOpen && trimmed.length >= 2;

  return (
    <div
      className="relative"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setIsListOpen(false);
      }}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5CE1E6]/80"
      >
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <circle cx="7" cy="7" r="4.6" />
          <path d="m10.6 10.6 3.4 3.4" />
        </svg>
      </span>
      <input
        ref={inputRef}
        type="search"
        role="combobox"
        aria-label="Search Wikipedia"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={
          highlighted >= 0 ? `${listId}-${highlighted}` : undefined
        }
        autoComplete="off"
        placeholder="Search all of Wikipedia"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setIsListOpen(true);
        }}
        onFocus={() => setIsListOpen(true)}
        onKeyDown={handleKeyDown}
        className="h-11 w-full rounded-xl border border-white/[0.12] bg-black/35 [color-scheme:dark] pl-10 pr-3 font-sans text-[16px] text-[#F5EFE0] placeholder:text-[#E8DFCA]/45 focus:border-[#5CE1E6]/70 focus:outline-none focus:ring-2 focus:ring-[#5CE1E6]/25 md:text-[14px]"
      />
      {showList && (
        <div className="absolute inset-x-0 top-full z-20 mt-1.5 overflow-hidden rounded-xl border border-[#5CE1E6]/35 bg-[#0A1322] shadow-[0_18px_48px_rgba(0,0,0,0.8)]">
          <ul id={listId} role="listbox" aria-label="Matching articles">
            {results.map((entry, i) => (
              <li
                key={entry.slug}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === highlighted}
                // Keeps focus in the input, so the list doesn't close first.
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => setHighlighted(i)}
                onClick={() => open(entry)}
                className={`flex min-h-[44px] cursor-pointer items-center gap-2.5 px-3.5 font-sans text-[14px] md:min-h-[38px] ${
                  i === highlighted
                    ? 'bg-[#5CE1E6]/15 text-white'
                    : 'text-[#E8DFCA]/90'
                }`}
              >
                <span aria-hidden="true" className="font-serif text-[#5CE1E6]/70">
                  W
                </span>
                <span className="min-w-0 truncate">{entry.title}</span>
              </li>
            ))}
          </ul>
          {results.length === 0 && (
            <p
              role="status"
              className="px-3.5 py-3 font-sans text-[13px] text-[#E8DFCA]/65"
            >
              {status === 'error'
                ? 'Search is unavailable. Check your connection and try again.'
                : status === 'done'
                  ? `No articles start with “${trimmed}”.`
                  : 'Searching…'}
            </p>
          )}
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Reader                                                                     */
/* -------------------------------------------------------------------------- */

const HistoryButton: React.FC<{
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: React.ReactNode;
}> = ({ label, disabled, onClick, children }) => (
  <button
    type="button"
    aria-label={label}
    title={label}
    disabled={disabled}
    onClick={onClick}
    className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-white/[0.12] bg-white/[0.04] font-sans text-[17px] leading-none text-[#E8DFCA] transition enabled:hover:border-[#5CE1E6]/60 enabled:hover:text-[#5CE1E6] disabled:opacity-30 md:h-9 md:w-9"
  >
    {children}
  </button>
);

const RelatedCard: React.FC<{
  preview: WikiPreview;
  onOpen: (slug: string, title: string) => void;
}> = ({ preview, onOpen }) => (
  <a
    href={wikiArticleUrl(preview.slug)}
    target="_blank"
    rel="noopener noreferrer"
    onClick={(e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      onOpen(preview.slug, preview.title);
    }}
    className="group flex min-h-[64px] items-center gap-3 rounded-xl border border-white/[0.09] bg-white/[0.03] p-2 transition hover:border-[#5CE1E6]/50 hover:bg-[#5CE1E6]/[0.07] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#5CE1E6]"
  >
    <span className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-lg bg-[#0E1A2E] font-serif text-[18px] text-[#5CE1E6]/60">
      {preview.imageUrl ? (
        <img
          src={preview.imageUrl}
          alt=""
          loading="lazy"
          className="h-full w-full object-cover object-[50%_25%]"
        />
      ) : (
        'W'
      )}
    </span>
    <span className="min-w-0">
      <span className="block truncate font-sans text-[13.5px] font-semibold text-[#F5EFE0] transition group-hover:text-[#5CE1E6]">
        {preview.title}
      </span>
      {preview.description && (
        <span className="line-clamp-2 block font-sans text-[12.5px] leading-snug text-[#E8DFCA]/60">
          {preview.description}
        </span>
      )}
    </span>
  </a>
);

type LoadState<T> =
  | { status: 'loading' }
  | { status: 'ready'; value: T }
  | { status: 'error'; code: number | null };

function useWikiRequest<T>(
  slug: string | null,
  attempt: number,
  load: (slug: string) => Promise<T>
): LoadState<T> {
  const key = `${attempt}:${slug}`;
  const [result, setResult] = useState<{ key: string; state: LoadState<T> }>();
  useEffect(() => {
    if (!slug) return;
    let isCurrent = true;
    const settle = (state: LoadState<T>) => {
      if (isCurrent) setResult({ key, state });
    };
    load(slug).then(
      (value) => settle({ status: 'ready', value }),
      (error: unknown) =>
        settle({
          status: 'error',
          code: error instanceof WikiError ? error.status : null,
        })
    );
    return () => {
      isCurrent = false;
    };
  }, [slug, key, load]);
  // A result for another article must never show under the current title.
  return result?.key === key ? result.state : { status: 'loading' };
}

const DESKTOP_QUERY = '(min-width: 768px)';

/** Panels float and drag from 768px up. Below that they are fixed sheets. */
export function useIsDesktop(): boolean {
  const [isDesktop, setIsDesktop] = useState(
    () => window.matchMedia(DESKTOP_QUERY).matches
  );
  useEffect(() => {
    const media = window.matchMedia(DESKTOP_QUERY);
    const update = () => setIsDesktop(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  return isDesktop;
}

export const WikiPortalPopover: React.FC<WikiPortalPopoverProps> = ({
  isOpen,
  slug,
  ...rest
}) =>
  (isOpen ?? slug !== null)
    ? createPortal(<WikiReader slug={slug} {...rest} />, document.body)
    : null;

/** Mounted only while open, so closing the reader clears its history. */
const WikiReader: React.FC<Omit<WikiPortalPopoverProps, 'isOpen'>> = ({
  slug,
  title,
  onClose,
  onNavigate,
}) => {
  const headingId = useId();
  const isDesktop = useIsDesktop();
  const { panelStyle, dragHandleProps } = useDraggableWindow();
  const panelRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const crumbsRef = useRef<HTMLDivElement>(null);
  const [attempt, setAttempt] = useState(0);
  const [nav, setNav] = useState<{ entries: HistoryEntry[]; index: number }>(
    () =>
      slug
        ? {
            entries: [
              { slug: normalizeWikiSlug(slug), title: title ?? slugToTitle(slug) },
            ],
            index: 0,
          }
        : { entries: [], index: -1 }
  );
  const current = nav.entries[nav.index] ?? null;

  const push = useCallback((nextSlug: string, nextTitle?: string) => {
    const next = normalizeWikiSlug(nextSlug);
    setNav((prev) => {
      if (prev.entries[prev.index]?.slug === next) return prev;
      const entries = [
        ...prev.entries.slice(0, prev.index + 1),
        { slug: next, title: nextTitle ?? slugToTitle(next) },
      ];
      return { entries, index: entries.length - 1 };
    });
  }, []);

  useEffect(() => {
    if (slug) push(slug, title);
    // `title` is only a loading label, so it must not trigger navigation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, push]);

  const open = useCallback(
    (nextSlug: string, nextTitle?: string) => {
      push(nextSlug, nextTitle);
      onNavigate?.(normalizeWikiSlug(nextSlug), nextTitle ?? slugToTitle(nextSlug));
    },
    [push, onNavigate]
  );

  const goTo = (index: number) => {
    const entry = nav.entries[index];
    if (!entry) return;
    setNav((prev) => ({ ...prev, index }));
    onNavigate?.(entry.slug, entry.title);
  };

  const article = useWikiRequest(current?.slug ?? null, attempt, loadArticle);
  const related = useWikiRequest(current?.slug ?? null, attempt, loadRelated);
  const loaded = article.status === 'ready' ? article.value : null;

  const [failedImages, setFailedImages] = useState<string[]>([]);
  const heroUrl = useMemo(
    () =>
      [loaded?.imageUrl, loaded?.fallbackImageUrl].find(
        (url): url is string => !!url && !failedImages.includes(url)
      ) ?? null,
    [loaded, failedImages]
  );

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
    crumbsRef.current
      ?.querySelector('[aria-current="page"]')
      ?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
  }, [current?.slug]);

  // The capture phase and stopPropagation keep a modal underneath open.
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      // With text in the search bar, the first Escape only clears the search.
      if (e.target instanceof HTMLInputElement && e.target.value) return;
      e.stopPropagation();
      e.preventDefault();
      onCloseRef.current();
    };
    window.addEventListener('keydown', onKeyDown, { capture: true });
    return () =>
      window.removeEventListener('keydown', onKeyDown, { capture: true });
  }, []);

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    if (!panel.contains(previousFocus)) panel.focus({ preventScroll: true });
    return () => previousFocus?.focus?.({ preventScroll: true });
  }, []);

  const articleUrl = current ? wikiArticleUrl(current.slug) : null;
  const relatedItems =
    related.status === 'ready'
      ? related.value.filter((r) => r.slug !== loaded?.slug)
      : [];

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center md:pointer-events-none md:items-center md:justify-end md:p-5">
      <button
        type="button"
        aria-label="Close Wikipedia reader"
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-black/65 md:hidden"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-labelledby={headingId}
        tabIndex={-1}
        data-draggable-panel
        // The timeline steps through chapters on arrow keys pressed on window.
        onKeyDown={(e) => e.stopPropagation()}
        className="pointer-events-auto relative flex h-[94dvh] w-full flex-col overflow-hidden rounded-t-2xl border-t border-[#5CE1E6]/40 bg-[#070D19]/[0.98] text-[#E8DFCA] shadow-[0_24px_64px_rgba(0,0,0,0.85)] outline-none backdrop-blur-xl md:h-[min(860px,calc(100dvh-40px))] md:w-[480px] md:rounded-2xl md:border"
        style={isDesktop ? panelStyle : undefined}
      >
        <header
          {...(isDesktop ? dragHandleProps : {})}
          className="flex shrink-0 items-center gap-2 border-b border-white/[0.08] bg-[#0B1424] px-3 py-2 md:cursor-grab"
        >
          <span
            aria-hidden="true"
            className="hidden select-none font-mono text-[14px] text-[#E8DFCA]/35 md:block"
          >
            ⋮⋮
          </span>
          <span
            aria-hidden="true"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-[#5CE1E6]/40 bg-[#5CE1E6]/10 font-serif text-[17px] font-bold text-[#5CE1E6]"
          >
            W
          </span>
          <span className="min-w-0 flex-1 truncate font-serif text-[15px] font-semibold tracking-wide text-[#F5EFE0]">
            Wikipedia reader
          </span>
          <HistoryButton
            label="Back"
            disabled={nav.index <= 0}
            onClick={() => goTo(nav.index - 1)}
          >
            ←
          </HistoryButton>
          <HistoryButton
            label="Forward"
            disabled={nav.index >= nav.entries.length - 1}
            onClick={() => goTo(nav.index + 1)}
          >
            →
          </HistoryButton>
          <HistoryButton label="Close" disabled={false} onClick={onClose}>
            ✕
          </HistoryButton>
        </header>

        <div className="shrink-0 border-b border-white/[0.06] px-3 py-2.5">
          <WikiSearchBar autoFocus={!slug} onOpen={open} />
          {nav.entries.length > 1 && (
            <nav aria-label="Articles you opened" className="mt-2">
              <div
                ref={crumbsRef}
                className="flex items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {nav.entries.map((entry, i) => (
                  <React.Fragment key={`${i}-${entry.slug}`}>
                    {i > 0 && (
                      <span aria-hidden="true" className="text-[#E8DFCA]/30">
                        ›
                      </span>
                    )}
                    <button
                      type="button"
                      aria-current={i === nav.index ? 'page' : undefined}
                      onClick={() => goTo(i)}
                      className={`min-h-[36px] max-w-[180px] shrink-0 truncate rounded-md px-2 font-sans text-[12.5px] transition md:min-h-[26px] ${
                        i === nav.index
                          ? 'bg-[#F4C430]/15 font-semibold text-[#F4C430]'
                          : 'text-[#E8DFCA]/65 hover:text-[#5CE1E6]'
                      }`}
                    >
                      {entry.title}
                    </button>
                  </React.Fragment>
                ))}
              </div>
            </nav>
          )}
        </div>

        <div
          ref={scrollRef}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
        >
          {!current && (
            <div className="px-6 py-16 text-center">
              <h2
                id={headingId}
                className="font-serif text-[20px] font-semibold text-[#F5EFE0]"
              >
                Look up anything
              </h2>
              <p className="mx-auto mt-2 max-w-[300px] font-sans text-[14px] leading-relaxed text-[#E8DFCA]/65">
                Search for a person, place, people, or event. Articles open here,
                beside the globe.
              </p>
            </div>
          )}

          {current && article.status === 'loading' && (
            <div aria-busy="true">
              <div className="h-56 animate-pulse bg-white/[0.05]" />
              <div className="space-y-3 p-5">
                <h2
                  id={headingId}
                  className="font-serif text-[22px] font-semibold text-[#F5EFE0]"
                >
                  {current.title}
                </h2>
                {['100%', '94%', '97%', '62%'].map((width) => (
                  <div
                    key={width}
                    className="h-3.5 animate-pulse rounded bg-white/[0.06]"
                    style={{ width }}
                  />
                ))}
              </div>
            </div>
          )}

          {current && article.status === 'error' && (
            <div role="alert" className="px-6 py-14 text-center">
              <h2
                id={headingId}
                className="font-serif text-[20px] font-semibold text-[#F5EFE0]"
              >
                {current.title}
              </h2>
              <p className="mx-auto mt-2 max-w-[320px] font-sans text-[14px] leading-relaxed text-[#E8DFCA]/70">
                {article.code === 404
                  ? 'Wikipedia has no article with this exact title. Try the search bar.'
                  : article.code === 429
                    ? 'Wikipedia is limiting requests from this network. Wait a minute, then try again.'
                    : 'The article didn’t load. Check your connection and try again.'}
              </p>
              {article.code !== 404 && (
                <button
                  type="button"
                  onClick={() => setAttempt((n) => n + 1)}
                  className="mt-4 min-h-[44px] rounded-xl border border-[#5CE1E6]/50 bg-[#5CE1E6]/10 px-5 font-sans text-[14px] font-semibold text-[#5CE1E6] transition hover:bg-[#5CE1E6]/20"
                >
                  Try again
                </button>
              )}
            </div>
          )}

          {current && loaded && (
            <article>
              {heroUrl && (
                <a
                  href={articleUrl ?? undefined}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Open ${loaded.title} on Wikipedia`}
                  className="block"
                >
                  <ArchivalImageFrame
                    src={heroUrl}
                    alt={loaded.title}
                    className="h-60 w-full md:h-64"
                    onError={() => setFailedImages((prev) => [...prev, heroUrl])}
                  />
                </a>
              )}
              <div className="px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-4">
                {loaded.description && (
                  <p className="inline-block rounded-full border border-[#F4C430]/40 bg-[#F4C430]/10 px-3 py-1 font-sans text-[12.5px] leading-snug text-[#F4C430]">
                    {loaded.description}
                  </p>
                )}
                <h2
                  id={headingId}
                  className="mt-2 font-serif text-[25px] font-semibold leading-tight text-[#FBF6E9]"
                >
                  {loaded.title}
                </h2>
                {loaded.isDisambiguation && (
                  <p className="mt-2 font-sans text-[13.5px] text-[#5CE1E6]">
                    This title covers several topics. Pick one from the list
                    below, or search for a more specific name.
                  </p>
                )}
                <div className="mt-3 space-y-3 font-sans text-[15px] leading-[1.7] text-[#E8DFCA]/95">
                  {loaded.extract
                    .split(/\n+/)
                    .filter(Boolean)
                    .map((paragraph, i) => (
                      <p key={i}>
                        <WikiRichText
                          text={paragraph}
                          onOpenWikiSlug={open}
                          excludeSlug={loaded.slug}
                        />
                      </p>
                    ))}
                </div>
                <a
                  href={articleUrl ?? undefined}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-5 flex min-h-[46px] items-center justify-center rounded-xl border border-[#5CE1E6]/60 bg-[#5CE1E6]/15 px-4 text-center font-sans text-[14px] font-semibold text-[#CFF6F8] transition hover:bg-[#5CE1E6]/25 hover:text-white"
                >
                  Open Full Article on Wikipedia.org ↗
                </a>

                {relatedItems.length > 0 && (
                  <section className="mt-6">
                    <h3 className="font-serif text-[16px] font-semibold text-[#F4C430]">
                      {loaded.isDisambiguation
                        ? 'Articles this could mean'
                        : 'Related articles'}
                    </h3>
                    <div className="mt-2.5 grid gap-2">
                      {relatedItems.map((preview) => (
                        <RelatedCard
                          key={preview.slug}
                          preview={preview}
                          onOpen={open}
                        />
                      ))}
                    </div>
                  </section>
                )}
                {related.status === 'loading' && (
                  <p
                    role="status"
                    className="mt-6 font-sans text-[13px] text-[#E8DFCA]/55"
                  >
                    Finding related articles…
                  </p>
                )}
                <p className="mt-6 font-sans text-[12.5px] leading-relaxed text-[#E8DFCA]/50">
                  Text from Wikipedia contributors, available under{' '}
                  <a
                    href="https://creativecommons.org/licenses/by-sa/4.0/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-2 hover:text-[#5CE1E6]"
                  >
                    CC BY-SA 4.0
                  </a>
                  .
                </p>
              </div>
            </article>
          )}
        </div>
      </div>
    </div>
  );
};

export default WikiPortalPopover;
