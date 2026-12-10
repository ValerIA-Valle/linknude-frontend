import { Link } from './link';

export interface Profile {
  id?: number;
  title?: string;
  displayName?: string;
  username?: string;
  bio: string;
  avatarUrl?: string;
  themeColor?: string;
  buttonStyle?: string;
  links?: Link[];
}