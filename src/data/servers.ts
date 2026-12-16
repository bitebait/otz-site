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
  official?: boolean;
  last_confirmed: string;
  logo?: string;
  contact?: string;
  login_port?: number;
  game_port?: number;
}

const priority = ({ official, status }: Server) => official ? 0 : status === 'verified' ? 1 : 2;
export const servers = Object.entries(import.meta.glob<Server>('./servers/*.json', {
  eager: true,
  import: 'default',
})).filter(([file]) => !file.startsWith('./servers/_')).map(([, server]) => server).sort((first, second) => priority(first) - priority(second) || first.name.localeCompare(second.name, 'en'));
export const officialServer = servers.find((server) => server.official)!;
