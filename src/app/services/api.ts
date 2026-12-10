import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { User } from '../models/user';
import { Profile } from '../models/profile';
import { Link } from '../models/link';

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private baseUrl = 'https://linknude-backend.onrender.com/api';

  constructor(private http: HttpClient) {}

  // Auth / User
  registerUser(user: User): Observable<User> {
    return this.http.post<User>(`${this.baseUrl}/users/register`, user);
  }

  // Profile
  getPublicProfile(username: string): Observable<Profile> {
    return this.http.get<Profile>(`${this.baseUrl}/public/${encodeURIComponent(username)}`);
  }

  getUserByUsername(username: string): Observable<User> {
    return this.http.get<User>(`${this.baseUrl}/users/${encodeURIComponent(username)}`);
  }

  getUserById(userId: number): Observable<User> {
    return this.http.get<User>(`${this.baseUrl}/users/${userId}`);
  }

  updateProfile(userId: number, profile: Pick<User, 'displayName' | 'bio' | 'avatarUrl'>): Observable<User> {
    return this.http.put<User>(`${this.baseUrl}/users/${userId}/profile`, profile);
  }

  // Links
  getUserLinks(userId: number): Observable<Link[]> {
    return this.http.get<Link[]>(`${this.baseUrl}/links/user/${userId}`);
  }

  getPublicLinks(username: string): Observable<Link[]> {
    return this.http.get<Link[]>(`${this.baseUrl}/links/public/${username}`);
  }

  createLink(userId: number, link: Link): Observable<Link> {
    return this.http.post<Link>(`${this.baseUrl}/links`, { ...link, userId });
  }

  updateLink(linkId: number, link: Link): Observable<Link> {
    return this.http.put<Link>(`${this.baseUrl}/links/${linkId}`, link);
  }

  deleteLink(linkId: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/links/${linkId}`);
  }

  reorderLinks(linkIds: number[]): Observable<void> {
    return this.http.put<void>(`${this.baseUrl}/links/reorder`, linkIds);
  }

  // Analytics
  registerClick(linkId: number): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/analytics/click/${linkId}`, {});
  }
}