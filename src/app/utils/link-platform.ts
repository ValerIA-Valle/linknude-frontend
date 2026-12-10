import { Link } from '../models/link';
import {
  siFacebook,
  siInstagram,
  siSpotify,
  siTiktok,
  siWhatsapp,
  siX,
  siYoutube
} from 'simple-icons';

export type PlatformId =
  | 'INSTAGRAM'
  | 'WHATSAPP'
  | 'TIKTOK'
  | 'YOUTUBE'
  | 'WEBSITE'
  | 'SPOTIFY'
  | 'FACEBOOK'
  | 'X';

export interface PlatformOption {
  id: PlatformId;
  name: string;
  icon: string;
  svgPath: string;
  placeholder: string;
  description: string;
}

export const PLATFORMS: PlatformOption[] = [
  { id: 'INSTAGRAM', name: 'Instagram', icon: '◎', svgPath: siInstagram.path, placeholder: '@tuusuario o URL', description: 'Comparte tu perfil o una publicación' },
  { id: 'WHATSAPP', name: 'WhatsApp', icon: '◉', svgPath: siWhatsapp.path, placeholder: '51987654321 o URL wa.me', description: 'Invita a conversar contigo' },
  { id: 'TIKTOK', name: 'TikTok', icon: '♪', svgPath: siTiktok.path, placeholder: '@tuusuario o URL', description: 'Lleva a todos tus videos' },
  { id: 'YOUTUBE', name: 'YouTube', icon: '▶', svgPath: siYoutube.path, placeholder: '@tu canal o URL', description: 'Comparte tu canal o video' },
  { id: 'WEBSITE', name: 'Sitio Web', icon: '↗', svgPath: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm6.92 9h-3.04a15.7 15.7 0 0 0-1.38-6.02A8.02 8.02 0 0 1 18.92 11ZM12 4c.84 1.22 1.52 3.66 1.78 7h-3.56c.26-3.34.94-5.78 1.78-7ZM4.08 13h3.04c.18 2.28.66 4.37 1.38 6.02A8.02 8.02 0 0 1 4.08 13Zm3.04-2H4.08a8.02 8.02 0 0 1 4.42-6.02A15.7 15.7 0 0 0 7.12 11ZM12 20c-.84-1.22-1.52-3.66-1.78-7h3.56c-.26 3.34-.94 5.78-1.78 7Zm2.5-.98A15.7 15.7 0 0 0 15.88 13h3.04a8.02 8.02 0 0 1-4.42 6.02Z', placeholder: 'https://tusitio.com', description: 'Añade tu web o portafolio' },
  { id: 'SPOTIFY', name: 'Spotify', icon: '≋', svgPath: siSpotify.path, placeholder: 'usuario o URL de Spotify', description: 'Tu perfil, playlist o podcast' },
  { id: 'FACEBOOK', name: 'Facebook', icon: 'f', svgPath: siFacebook.path, placeholder: '@tuusuario o URL', description: 'Conecta con tu comunidad' },
  { id: 'X', name: 'X', icon: '𝕏', svgPath: siX.path, placeholder: '@tuusuario o URL', description: 'Comparte tus publicaciones' }
];

export function getPlatform(link: Pick<Link, 'platform' | 'title' | 'url'>): PlatformOption {
  const id = (link.platform ?? '').toUpperCase();
  const byId = PLATFORMS.find(platform => platform.id === id);
  if (byId) return byId;

  const byTitle = PLATFORMS.find(platform => link.title.toLowerCase().includes(platform.name.toLowerCase()));
  return byTitle ?? platformFromUrl(link.url);
}

export function makePlatformUrl(platform: PlatformId, value: string): string | null {
  const input = value.trim();
  if (!input) return null;

  if (/^https?:\/\//i.test(input)) {
    return isValidPlatformUrl(platform, input) ? input : null;
  }

  const handle = input.replace(/\s/g, '').replace(/^@/, '');
  let url: string;
  switch (platform) {
    case 'INSTAGRAM':
      if (!/^[A-Za-z0-9._]{1,30}$/.test(handle)) return null;
      url = `https://www.instagram.com/${handle}`;
      break;
    case 'WHATSAPP': {
      if (!/^\+?[\d\s-]+$/.test(input)) return null;
      let number = input.replace(/[\s+-]/g, '');
      if (/^9\d{8}$/.test(number)) number = `51${number}`;
      if (!/^\d{8,15}$/.test(number)) return null;
      url = `https://wa.me/${number}`;
      break;
    }
    case 'TIKTOK':
      if (!/^[A-Za-z0-9._]{2,24}$/.test(handle)) return null;
      url = `https://www.tiktok.com/@${handle}`;
      break;
    case 'YOUTUBE':
      if (!/^[A-Za-z0-9._-]{2,100}$/.test(handle)) return null;
      url = `https://www.youtube.com/@${handle}`;
      break;
    case 'SPOTIFY':
      if (!/^[A-Za-z0-9_-]{1,100}$/.test(handle)) return null;
      url = `https://open.spotify.com/user/${handle}`;
      break;
    case 'FACEBOOK':
      if (!/^[A-Za-z0-9.]{5,50}$/.test(handle)) return null;
      url = `https://www.facebook.com/${handle}`;
      break;
    case 'X':
      if (!/^[A-Za-z0-9_]{1,15}$/.test(handle)) return null;
      url = `https://x.com/${handle}`;
      break;
    case 'WEBSITE':
      return null;
  }

  return isValidPlatformUrl(platform, url) ? url : null;
}

export function isValidPlatformUrl(platform: PlatformId, value: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    return false;
  }

  if (
    parsed.protocol !== 'https:' ||
    parsed.username !== '' ||
    parsed.password !== '' ||
    parsed.port !== ''
  ) return false;

  const path = parsed.pathname;
  switch (platform) {
    case 'INSTAGRAM':
      return /^([a-z0-9-]+\.)?instagram\.com$/i.test(parsed.hostname) &&
        /^\/[A-Za-z0-9._/-]{1,180}\/?$/.test(path) && !path.includes('//');
    case 'WHATSAPP':
      return (parsed.hostname === 'wa.me' && /^\/\d{8,15}\/?$/.test(path)) ||
        (parsed.hostname === 'api.whatsapp.com' && /^\/send\/?$/.test(path));
    case 'TIKTOK':
      return /^([a-z0-9-]+\.)?tiktok\.com$/i.test(parsed.hostname) &&
        /^\/(?:@[A-Za-z0-9._]{2,24}|[A-Za-z0-9._/-]{2,180})\/?$/.test(path) && !path.includes('//');
    case 'YOUTUBE':
      return ((/^([a-z0-9-]+\.)?youtube\.com$/i.test(parsed.hostname) &&
        /^\/(?:@[A-Za-z0-9._-]{2,100}|channel\/UC[A-Za-z0-9_-]+|c\/[A-Za-z0-9._-]+|user\/[A-Za-z0-9._-]+|watch|shorts\/[A-Za-z0-9_-]+|live\/[A-Za-z0-9_-]+)\/?$/.test(path)) ||
        (parsed.hostname === 'youtu.be' && /^\/[A-Za-z0-9_-]{6,20}\/?$/.test(path)));
    case 'SPOTIFY':
      return /^([a-z0-9-]+\.)?spotify\.com$/i.test(parsed.hostname) &&
        /^\/(?:user|artist|playlist|album|show|episode|track)\/[A-Za-z0-9_-]+\/?$/.test(path);
    case 'FACEBOOK':
      return /^(www\.)?facebook\.com$|^fb\.watch$/i.test(parsed.hostname) &&
        path.length > 1;
    case 'X':
      return /^(www\.)?(x\.com|twitter\.com)$/i.test(parsed.hostname) &&
        /^\/[A-Za-z0-9_]{1,15}(?:\/(?:status|photo|media)\/\d+)?\/?$/.test(path);
    case 'WEBSITE':
      return /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i.test(parsed.hostname);
  }
}

export function platformFromUrl(url: string): PlatformOption {
  let hostname = '';
  try {
    hostname = new URL(url).hostname.toLowerCase();
  } catch {
    return PLATFORMS[4];
  }

  if (/(^|\.)instagram\.com$/.test(hostname)) return PLATFORMS[0];
  if (hostname === 'wa.me' || /(^|\.)whatsapp\.com$/.test(hostname)) return PLATFORMS[1];
  if (/(^|\.)tiktok\.com$/.test(hostname)) return PLATFORMS[2];
  if (hostname === 'youtu.be' || /(^|\.)youtube\.com$/.test(hostname)) return PLATFORMS[3];
  if (/(^|\.)spotify\.com$/.test(hostname)) return PLATFORMS[5];
  if (hostname === 'fb.watch' || /(^|\.)facebook\.com$/.test(hostname)) return PLATFORMS[6];
  if (hostname === 'x.com' || /(^|\.)twitter\.com$/.test(hostname)) return PLATFORMS[7];
  return PLATFORMS[4];
}
