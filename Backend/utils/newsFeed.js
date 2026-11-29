/**
 * Live music news for Culture Pulse.
 * Pulls public RSS feeds from music publications, stores new articles,
 * and pushes them to connected clients over Socket.IO.
 */
import CultureNews from '../models/CultureNews.js';
import { getIO } from './socket.js';

const FEEDS = [
  { source: 'Pitchfork',     url: 'https://pitchfork.com/feed/feed-news/rss' },
  { source: 'Rolling Stone', url: 'https://www.rollingstone.com/music/music-news/feed/' },
  { source: 'Billboard',     url: 'https://www.billboard.com/c/music/music-news/feed/' },
  { source: 'Consequence',   url: 'https://consequence.net/feed/' },
];

const REFRESH_MS = 15 * 60 * 1000;   // every 15 minutes
const MIN_MANUAL_GAP_MS = 60 * 1000;  // manual refresh at most once a minute
const KEEP_DAYS = 30;
const BREAKING_HOURS = 3;

let lastFetchedAt = null;
let fetching = null;

// ─── Tiny RSS parsing helpers (no dependency needed) ──────────────────────
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', hellip: '…', mdash: '—', ndash: '–', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“' };

const decode = (s = '') =>
  s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m);

const stripHtml = (s = '') =>
  decode(decode(s).replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();

const tag = (xml, name) => {
  const m = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i'));
  return m ? m[1] : '';
};

const attr = (xml, name, attribute) => {
  const m = xml.match(new RegExp(`<${name}\\b[^>]*\\b${attribute}="([^"]+)"`, 'i'));
  return m ? decode(m[1]) : '';
};

function findImage(item) {
  const thumb = attr(item, 'media:thumbnail', 'url');
  if (thumb) return thumb;
  const media = attr(item, 'media:content', 'url');
  if (media && /\.(jpe?g|png|webp|gif)(\?|$)/i.test(media)) return media;
  const enclosure = item.match(/<enclosure\b[^>]*url="([^"]+)"[^>]*type="image/i);
  if (enclosure) return decode(enclosure[1]);
  const img = decode(tag(item, 'description') + tag(item, 'content:encoded')).match(/<img[^>]+src="([^"]+)"/i);
  return img ? img[1] : '';
}

// Rough topic detection from title, summary and feed categories
const CATEGORY_RULES = [
  ['awards',  /\b(grammy|grammys|award|awards|nominat\w*|oscar|brit awards|vmas?|ama|billboard music awards|wins best|hall of fame)\b/i],
  ['drama',   /\b(lawsuit|sues?|sued|court|arrest\w*|feud|beef|controvers\w*|accus\w*|allegation\w*|split|cancel\w*|backlash|slam\w*|charged|trial|died|dies|death|stroke)\b/i],
  ['fashion', /\b(fashion|met gala|runway|designer|style|collection|vogue|brand deal|sneaker)\b/i],
  ['viral',   /\b(tiktok|viral|meme|trend\w*|internet|fans react|goes viral|streaming record|chart record)\b/i],
  ['drops',   /\b(new album|new single|new song|releases?|announc\w*|drops?|out now|listen|premiere\w*|tour|tracklist|video)\b/i],
];

const categorize = (text) => CATEGORY_RULES.find(([, rx]) => rx.test(text))?.[0] || 'music';

function parseFeed(xml, source) {
  const items = xml.match(/<item\b[\s\S]*?<\/item>/gi) || [];
  return items.map((item) => {
    const title = stripHtml(tag(item, 'title'));
    const url = decode(tag(item, 'link')).trim();
    const summary = stripHtml(tag(item, 'description')).slice(0, 400);
    const content = stripHtml(tag(item, 'content:encoded')).slice(0, 1500);
    const categories = (item.match(/<category\b[^>]*>([\s\S]*?)<\/category>/gi) || [])
      .map((c) => stripHtml(c))
      .filter(Boolean);
    const published = new Date(decode(tag(item, 'pubDate')) || Date.now());
    const publishedAt = isNaN(published) ? new Date() : published;

    return {
      title,
      url,
      summary: summary || title,
      content,
      image: findImage(item),
      author: stripHtml(tag(item, 'dc:creator')),
      source,
      tags: categories.filter((c) => !/^(music|news|music news|news bites)$/i.test(c)).slice(0, 6),
      category: categorize(`${title} ${summary} ${categories.join(' ')}`),
      isBreaking: Date.now() - publishedAt.getTime() < BREAKING_HOURS * 3600 * 1000,
      publishedAt,
    };
  }).filter((a) => a.title && a.url);
}

async function fetchFeed({ source, url }) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; SoundSphere/1.0; +news reader)' },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`${source} responded ${res.status}`);
  return parseFeed(await res.text(), source);
}

// ─── Refresh ──────────────────────────────────────────────────────────────
async function runRefresh() {
  const results = await Promise.allSettled(FEEDS.map(fetchFeed));
  const articles = [];
  results.forEach((r, i) => {
    if (r.status === 'fulfilled') articles.push(...r.value);
    else console.warn(`News feed failed (${FEEDS[i].source}):`, r.reason?.message);
  });

  const existing = new Set(
    (await CultureNews.find({ url: { $in: articles.map((a) => a.url) } }).select('url').lean()).map((a) => a.url)
  );
  const fresh = articles.filter((a) => !existing.has(a.url));

  if (fresh.length) {
    const inserted = await CultureNews.insertMany(fresh, { ordered: false }).catch((e) => e.insertedDocs || []);
    const io = getIO();
    // Only push genuinely recent stories as notifications, not a backlog on first run
    if (io && lastFetchedAt) {
      inserted.forEach((a) => io.emit('newCultureNews', {
        _id: a._id, title: a.title, summary: a.summary, category: a.category,
        source: a.source, isBreaking: a.isBreaking, publishedAt: a.publishedAt,
      }));
    }
  }

  // Recompute breaking flags as stories age, and prune old ones
  const cutoff = new Date(Date.now() - BREAKING_HOURS * 3600 * 1000);
  await CultureNews.updateMany({ isBreaking: true, publishedAt: { $lt: cutoff } }, { isBreaking: false });
  await CultureNews.deleteMany({ publishedAt: { $lt: new Date(Date.now() - KEEP_DAYS * 86400 * 1000) } });

  lastFetchedAt = new Date();
  return { added: fresh.length, sources: results.filter((r) => r.status === 'fulfilled').length };
}

export function refreshNews({ manual = false } = {}) {
  if (fetching) return fetching;
  if (manual && lastFetchedAt && Date.now() - lastFetchedAt.getTime() < MIN_MANUAL_GAP_MS) {
    return Promise.resolve({ added: 0, skipped: true });
  }
  fetching = runRefresh()
    .catch((e) => { console.error('News refresh failed:', e.message); return { added: 0, error: e.message }; })
    .finally(() => { fetching = null; });
  return fetching;
}

export const getLastFetchedAt = () => lastFetchedAt;
export const getSources = () => FEEDS.map((f) => f.source);

export async function startNewsFeed() {
  // Remove the old placeholder articles that were seeded without a source link
  await CultureNews.deleteMany({ url: { $exists: false }, source: 'SoundSphere Culture Desk' });
  refreshNews();
  setInterval(() => refreshNews(), REFRESH_MS).unref();
}
