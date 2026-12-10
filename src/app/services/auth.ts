import { HttpClient, HttpResponse } from '@angular/common/http';
import { Injectable, signal } from '@angular/core';
import { map, Observable, tap } from 'rxjs';
import { LoginCredentials, RegisterCredentials, UserSession } from '../models/user';

const SESSION_KEY = 'nude-rose-session';
const AUTH_URL = 'https://linknude-backend.onrender.com/api/auth';

@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly currentUser = signal<UserSession | null>(this.readSession());

  constructor(private http: HttpClient) {}

  login(credentials: LoginCredentials): Observable<UserSession> {
    return this.authenticate(`${AUTH_URL}/login`, credentials);
  }

  register(credentials: RegisterCredentials): Observable<UserSession> {
    return this.authenticate(`${AUTH_URL}/register`, credentials);
  }

  logout(): void {
    localStorage.removeItem(SESSION_KEY);
    this.currentUser.set(null);
  }

  updateCurrentUser(user: UserSession): void {
    this.saveSession(user);
  }

  private authenticate(url: string, payload: LoginCredentials | RegisterCredentials): Observable<UserSession> {
    return this.http.post<UserSession>(url, payload, { observe: 'response' }).pipe(
      map(response => this.requireSuccessfulUser(response)),
      tap(user => this.saveSession(user))
    );
  }

  private requireSuccessfulUser(response: HttpResponse<UserSession>): UserSession {
    if ((response.status !== 200 && response.status !== 201) || !response.body) {
      throw new Error('El servidor no devolvió un usuario válido.');
    }

    return response.body;
  }

  private saveSession(user: UserSession): void {
    if (typeof user.id !== 'number' || !user.username || !user.email) {
      throw new Error('La respuesta de autenticación no contiene un usuario válido.');
    }

    const session: UserSession = {
      id: user.id,
      username: user.username,
      email: user.email,
      displayName: user.displayName ?? user.username,
      bio: user.bio ?? '',
      avatarUrl: user.avatarUrl ?? ''
    };

    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    this.currentUser.set(session);
  }

  private readSession(): UserSession | null {
    const savedSession = localStorage.getItem(SESSION_KEY);
    if (!savedSession) return null;

    try {
      const session: UserSession = JSON.parse(savedSession);
      if (
        typeof session.id !== 'number' ||
        typeof session.username !== 'string' ||
        typeof session.email !== 'string'
      ) {
        localStorage.removeItem(SESSION_KEY);
        return null;
      }

      return session;
    } catch {
      localStorage.removeItem(SESSION_KEY);
      return null;
    }
  }
}
