export interface ParsedMediaEmbed {
  platform: 'youtube' | 'instagram' | 'tiktok' | 'direct' | 'unknown';
  embedUrl: string | null;
  originalUrl: string;
}

export function isSafeHttpUrl(rawUrl?: string): boolean {
  if (!rawUrl) return false;
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export interface ParseMediaOptions {
  autoPlayMuted?: boolean;
}

export function detectMediaTypeFromUrl(rawUrl?: string): 'youtube' | 'instagram' | 'tiktok' | 'audio' | 'article' {
  const parsed = parseSocialMediaUrl(rawUrl);
  if (!parsed) return 'article';
  if (parsed.platform === 'youtube' || parsed.platform === 'instagram' || parsed.platform === 'tiktok') {
    return parsed.platform;
  }
  if (parsed.platform === 'direct' && /\.(mp3|wav|ogg)(\?.*)?$/i.test(parsed.originalUrl)) {
    return 'audio';
  }
  return 'article';
}

export function parseSocialMediaUrl(rawUrl?: string, options?: ParseMediaOptions): ParsedMediaEmbed | null {
  if (!rawUrl || !isSafeHttpUrl(rawUrl)) return null;
  const trimmed = rawUrl.trim();
  const autoPlayMuted = Boolean(options?.autoPlayMuted);

  try {
    const url = new URL(trimmed);
    const host = url.hostname.replace(/^www\./, '').toLowerCase();

    // YouTube & Shorts & Live
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtu.be') {
      let videoId: string | null = null;
      if (host === 'youtu.be') {
        videoId = url.pathname.split('/').filter(Boolean)[0] ?? null;
      } else if (url.pathname.startsWith('/shorts/')) {
        videoId = url.pathname.split('/')[2] ?? null;
      } else if (url.pathname.startsWith('/live/')) {
        videoId = url.pathname.split('/')[2] ?? null;
      } else if (url.pathname.startsWith('/embed/')) {
        videoId = url.pathname.split('/')[2] ?? null;
      } else {
        videoId = url.searchParams.get('v');
      }
      if (videoId && /^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
        const params = new URLSearchParams({
          rel: '0',
          playsinline: '1',
        });
        if (autoPlayMuted) {
          params.set('autoplay', '1');
          params.set('mute', '1');
        }
        return {
          platform: 'youtube',
          embedUrl: `https://www.youtube.com/embed/${videoId}?${params.toString()}`,
          originalUrl: trimmed,
        };
      }
    }

    // Instagram Reels / Posts
    if (host === 'instagram.com') {
      const parts = url.pathname.split('/').filter(Boolean);
      if (parts.length >= 2 && (parts[0] === 'p' || parts[0] === 'reel' || parts[0] === 'reels' || parts[0] === 'tv')) {
        const type = parts[0] === 'reels' ? 'reel' : parts[0];
        const shortcode = parts[1];
        if (/^[a-zA-Z0-9_-]{5,40}$/.test(shortcode)) {
          return {
            platform: 'instagram',
            embedUrl: `https://www.instagram.com/${type}/${shortcode}/embed`,
            originalUrl: trimmed,
          };
        }
      }
    }

    // TikTok Videos
    if (host === 'tiktok.com' || host.endsWith('.tiktok.com')) {
      const match = url.pathname.match(/\/video\/(\d+)/);
      if (match?.[1]) {
        return {
          platform: 'tiktok',
          embedUrl: `https://www.tiktok.com/embed/v2/${match[1]}`,
          originalUrl: trimmed,
        };
      }
    }

    // Direct Video / Audio / Embed URL
    if (/\.(mp4|webm|m3u8|mp3|wav|ogg)(\?.*)?$/i.test(url.pathname)) {
      return {
        platform: 'direct',
        embedUrl: trimmed,
        originalUrl: trimmed,
      };
    }

    return {
      platform: 'unknown',
      embedUrl: null,
      originalUrl: trimmed,
    };
  } catch {
    return null;
  }
}
