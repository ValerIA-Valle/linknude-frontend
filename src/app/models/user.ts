export interface User {
  id?: number;
  username: string;
  email: string;
  password?: string;
  displayName?: string;
  bio?: string;
  avatarUrl?: string;
}

export interface LoginCredentials {
  identifier: string;
  password: string;
}

export interface RegisterCredentials {
  displayName: string;
  username: string;
  email: string;
  password: string;
}

export interface UserSession {
  id: number;
  username: string;
  email: string;
  displayName?: string;
  bio?: string;
  avatarUrl?: string;
}
