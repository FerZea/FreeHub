import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map } from 'rxjs';

import { User } from '../interfaces/user.interface';

@Injectable({ providedIn: 'root' })
export class UsersService {
  private http = inject(HttpClient);

  list() {
    return this.http.get<{ data: User[] }>('/api/users').pipe(map(({ data }) => data));
  }

  save(details: Omit<User, 'id'>, password: string, id?: string) {
    const request = id
      ? this.http.patch<{ data: User }>(`/api/users/${id}`, details)
      : this.http.post<{ data: User }>('/api/users', { ...details, password });

    return request.pipe(map(({ data }) => data));
  }

  delete(id: string) {
    return this.http.delete(`/api/users/${id}`);
  }
}
