import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map } from 'rxjs';

import { Comment } from '../interfaces/comment.interface';

@Injectable({ providedIn: 'root' })
export class CommentsService {
  private http = inject(HttpClient);

  list(resourceId: string) {
    return this.http.get<{ data: Comment[] }>(`/api/resources/${resourceId}/comments`).pipe(
      map(({ data }) => data),
    );
  }

  save(resourceId: string, text: string, id?: string) {
    const request = id
      ? this.http.patch<{ data: Comment }>(`/api/comments/${id}`, { text })
      : this.http.post<{ data: Comment }>(`/api/resources/${resourceId}/comments`, { text });

    return request.pipe(map(({ data }) => data));
  }

  delete(id: string) {
    return this.http.delete(`/api/comments/${id}`);
  }
}
