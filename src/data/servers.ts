import type { Locale } from '../config';

export interface Server {
  slug: string;
  name: string;
  url: string;
  region: string;
  protocol: string;
  style: string;
  style_other?: string;
  rates: string;
  description: string | Partial<Record<Locale, string>>;
  otz_version?: string;
  languages?: string[];
  status: 'verified' | 'community';
  last_confirmed: string;
  logo?: string;
  contact?: string;
  login_port?: number;
  game_port?: number;
}

const priority = ({ status }: Server) => (status === 'verified' ? 0 : 1);
export const servers = Object.entries(import.meta.glob<Server>('./servers/*.json', {
  eager: true,
  import: 'default',
})).filter(([file]) => !file.startsWith('./servers/_')).map(([, server]) => server).sort((first, second) => priority(first) - priority(second) || first.name.localeCompare(second.name, 'en'));
