import { Story } from '../types';

const OFFLINE_STORIES_KEY = 'cgs_offline_stories_v1';
const CATALOG_CACHE_KEY = 'cgs_catalog_cache_v1';

export function getOfflineStories(): Story[] {
  try {
    const raw = localStorage.getItem(OFFLINE_STORIES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function isStorySavedOffline(storyId: string): boolean {
  return getOfflineStories().some((s) => s.id === storyId);
}

export function saveStoryOffline(story: Story): Story[] {
  const existing = getOfflineStories().filter((s) => s.id !== story.id);
  const next = [story, ...existing].slice(0, 50);
  try {
    localStorage.setItem(OFFLINE_STORIES_KEY, JSON.stringify(next));
  } catch {
    // Storage quota fallback: trim oldest
    localStorage.setItem(OFFLINE_STORIES_KEY, JSON.stringify(next.slice(0, 15)));
  }
  return next;
}

export function removeOfflineStory(storyId: string): Story[] {
  const next = getOfflineStories().filter((s) => s.id !== storyId);
  localStorage.setItem(OFFLINE_STORIES_KEY, JSON.stringify(next));
  return next;
}

export function cacheCatalogSnapshot(stories: Story[]): void {
  try {
    localStorage.setItem(
      CATALOG_CACHE_KEY,
      JSON.stringify({ updatedAt: Date.now(), stories: stories.slice(0, 40) })
    );
  } catch {
    // Ignore quota errors
  }
}

export function getCachedCatalogSnapshot(): Story[] {
  try {
    const raw = localStorage.getItem(CATALOG_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as { stories?: Story[] };
    return Array.isArray(parsed.stories) ? parsed.stories : [];
  } catch {
    return [];
  }
}
