import { MetadataRoute } from 'next';
import { PRIVATE_PATHS, absoluteUrl } from '@/lib/seo/site';

/**
 * Crawler policy
 *
 * Public pages (home, products, categories, locations, areas, about, contact)
 * are open to search engines and to AI search/answer crawlers, because being
 * cited in Google, Bing, ChatGPT Search, Perplexity, etc. is a business goal.
 * Private paths (admin, API, cart, checkout) are disallowed for every crawler;
 * they are also protected by auth/noindex, robots.txt is not a security control.
 *
 * AI *training* crawlers are a business choice, not a search-visibility one.
 * They are allowed by default; set BLOCK_AI_TRAINING_CRAWLERS=true to opt out
 * without affecting search or AI-answer visibility.
 */

// Search engines and AI answer/search crawlers (fetch pages to show or cite them).
const SEARCH_AND_ANSWER_BOTS = [
  'Googlebot',
  'Bingbot',
  'Applebot',
  'DuckDuckBot',
  'OAI-SearchBot', // ChatGPT search results
  'ChatGPT-User', // ChatGPT fetching a page a user asked about
  'PerplexityBot',
  'Perplexity-User',
  'Claude-SearchBot',
  'Claude-User',
];

// Crawlers that collect content for model training / Gemini (not needed for search ranking).
const AI_TRAINING_BOTS = ['GPTBot', 'Google-Extended', 'ClaudeBot', 'CCBot', 'Applebot-Extended', 'meta-externalagent', 'Bytespider'];

export default function robots(): MetadataRoute.Robots {
  const blockTraining = process.env.BLOCK_AI_TRAINING_CRAWLERS === 'true';

  const rules: MetadataRoute.Robots['rules'] = [
    { userAgent: '*', allow: '/', disallow: PRIVATE_PATHS },
    { userAgent: SEARCH_AND_ANSWER_BOTS, allow: '/', disallow: PRIVATE_PATHS },
    blockTraining
      ? { userAgent: AI_TRAINING_BOTS, disallow: '/' }
      : { userAgent: AI_TRAINING_BOTS, allow: '/', disallow: PRIVATE_PATHS },
  ];

  return {
    rules,
    sitemap: absoluteUrl('/sitemap.xml'),
  };
}
