import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { catchError, map, of, tap } from 'rxjs';

import { User } from '../interfaces/user.interface';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private http = inject(HttpClient);
  private currentUser = signal<User | null>(null);
  private sessionToken = signal(sessionStorage.getItem('freehub-token'));

  readonly user = this.currentUser.asReadonly();
  readonly token = this.sessionToken.asReadonly();

  register(details: { name: string; email: string; password: string }) {
    return this.http.post<{ data: User }>('/api/auth/register', details);
  }

  login(details: { email: string; password: string }) {
    return this.http.post<{ data: { token: string; user: User } }>('/api/auth/login', details).pipe(
      tap(({ data }) => {
        sessionStorage.setItem('freehub-token', data.token);
        this.sessionToken.set(data.token);
        this.currentUser.set(data.user);
      }),
    );
  }

  restoreSession() {
    if (!this.token()) return of(null);

    return this.http.get<{ data: User }>('/api/auth/me').pipe(
      map(({ data }) => data),
      tap((user) => this.currentUser.set(user)),
      catchError(() => of(null)),
    );
  }

  updateProfile(user: User): void {
    if (this.user()?.id === user.id) this.currentUser.set(user);
  }

  logout(): void {
    sessionStorage.removeItem('freehub-token');
    this.sessionToken.set(null);
    this.currentUser.set(null);
  }
}
