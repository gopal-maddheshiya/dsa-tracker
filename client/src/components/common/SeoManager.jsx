import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const DEFAULT_SITE_URL = 'https://dsa-tracker-xi-weld.vercel.app';
const SITE_ORIGIN = (import.meta.env.VITE_SITE_URL || DEFAULT_SITE_URL).replace(/\/+$/, '');

const INDEX_ROBOTS = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
const NOINDEX_ROBOTS = 'noindex, nofollow';

const PUBLIC_ROUTE_META = {
  '/': {
    title: 'DSA Tracker — Spaced Repetition LeetCode & Coding Prep',
    description:
      'Free DSA Tracker to log LeetCode & GfG problems, detect weak topics, schedule Leitner spaced repetition reviews, and get Gemini AI coding prep coaching.',
    robots: INDEX_ROBOTS,
    canonicalPath: '/',
  },
  '/login': {
    title: 'Sign In — DSA Tracker | Spaced Repetition Coding Prep',
    description:
      'Sign in to DSA Tracker or launch Try Demo Workspace with 35 preloaded problems to review spaced repetition queues and AI topic insights.',
    robots: INDEX_ROBOTS,
    canonicalPath: '/login',
  },
  '/signup': {
    title: 'Create Free Account — DSA Tracker',
    description:
      'Create a free DSA Tracker account to track LeetCode, GeeksforGeeks, and CodeChef problems, monitor recall rates, and prepare for coding interviews.',
    robots: INDEX_ROBOTS,
    canonicalPath: '/signup',
  },
};

const PRIVATE_ROUTE_META = {
  '/dashboard': {
    title: 'Dashboard — DSA Tracker',
    description: 'Daily DSA practice cockpit, streak counter, priority revision mission, and solve velocity.',
  },
  '/problems': {
    title: 'Problem Bank — DSA Tracker',
    description: 'Search, filter, and log practice attempts across LeetCode, GeeksforGeeks, CodeChef, and HackerRank.',
  },
  '/revision': {
    title: 'Spaced Repetition Queue — DSA Tracker',
    description: 'Deterministic Leitner review queue surfacing overdue and weak coding interview problems.',
  },
  '/analytics': {
    title: 'Analytics & Gemini AI Coach — DSA Tracker',
    description: 'Deep topic mastery breakdown, solve velocity trends, recall analytics, and Gemini AI study recommendations.',
  },
  '/profile': {
    title: 'Developer Profile — DSA Tracker',
    description: 'Manage your coding track, cumulative DSA stats, and connected LeetCode, Codeforces, and GitHub handles.',
  },
  '/settings': {
    title: 'Settings — DSA Tracker',
    description: 'Configure theme preferences, daily goals, and spaced repetition reminder settings.',
  },
  '/reset-password': {
    title: 'Reset Password — DSA Tracker',
    description: 'Securely reset your DSA Tracker account password.',
  },
};

function resolveRouteMeta(pathname, isAuthenticated) {
  if (pathname === '/' && !isAuthenticated) {
    return PUBLIC_ROUTE_META['/'];
  }
  if (pathname === '/' && isAuthenticated) {
    return {
      ...PRIVATE_ROUTE_META['/dashboard'],
      robots: NOINDEX_ROBOTS,
      canonicalPath: '/dashboard',
    };
  }
  if (PUBLIC_ROUTE_META[pathname]) {
    return PUBLIC_ROUTE_META[pathname];
  }
  if (pathname.startsWith('/problems/') && pathname !== '/problems') {
    return {
      title: 'Problem Workspace & Attempts — DSA Tracker',
      description: 'Review attempt history, approach notes, and spaced repetition interval for this problem.',
      robots: NOINDEX_ROBOTS,
      canonicalPath: pathname,
    };
  }
  if (PRIVATE_ROUTE_META[pathname]) {
    return {
      ...PRIVATE_ROUTE_META[pathname],
      robots: NOINDEX_ROBOTS,
      canonicalPath: pathname,
    };
  }
  return {
    title: 'Page Not Found — DSA Tracker',
    description: 'The requested page could not be found on DSA Tracker.',
    robots: NOINDEX_ROBOTS,
    canonicalPath: pathname || '/',
  };
}

function upsertMeta(attrName, attrValue, content) {
  let tag = document.head.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attrName, attrValue);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

function upsertLink(rel, href) {
  let link = document.head.querySelector(`link[rel="${rel}"]`);
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', rel);
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

/**
 * SeoManager: Keeps <title>, canonical URL, robots directives, and OpenGraph/Twitter tags
 * synchronized on every client-side navigation for clean search indexing & Chrome tab clarity.
 */
export default function SeoManager() {
  const { pathname } = useLocation();
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    const meta = resolveRouteMeta(pathname, isAuthenticated);
    const canonicalUrl = `${SITE_ORIGIN}${meta.canonicalPath}`;

    document.title = meta.title;
    upsertMeta('name', 'description', meta.description);
    upsertMeta('name', 'robots', meta.robots);
    upsertLink('canonical', canonicalUrl);

    upsertMeta('property', 'og:title', meta.title);
    upsertMeta('property', 'og:description', meta.description);
    upsertMeta('property', 'og:url', canonicalUrl);

    upsertMeta('name', 'twitter:title', meta.title);
    upsertMeta('name', 'twitter:description', meta.description);
    upsertMeta('name', 'twitter:url', canonicalUrl);
  }, [pathname, isAuthenticated]);

  return null;
}
