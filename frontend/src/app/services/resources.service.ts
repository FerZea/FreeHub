import { HttpClient, HttpContext } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { finalize, forkJoin, map, tap } from 'rxjs';

import { NamedItem, Resource, ResourceInput } from '../interfaces/resource.interface';
import { HANDLE_EXPIRED_SESSION } from '../interceptors/auth.interceptor';

export type Classification = 'categories' | 'tags' | 'resource-types';

@Injectable({ providedIn: 'root' })
export class ResourcesService {
  private http = inject(HttpClient);
  private items = signal<Resource[]>([]);

  readonly resources = this.items.asReadonly();
  readonly categories = signal<NamedItem[]>([]);
  readonly tags = signal<NamedItem[]>([]);
  readonly resourceTypes = signal<NamedItem[]>([]);
  readonly loading = signal(false);
  readonly error = signal(false);
  readonly classificationsError = signal(false);
  readonly classificationsLoading = signal(false);

  readonly searchText = signal('');
  readonly category = signal('');
  readonly tag = signal('');
  readonly resourceType = signal('');

  readonly filteredResources = computed(() => {
    const title = this.searchText().trim().toLowerCase();
    const category = this.category();
    const tag = this.tag();
    const type = this.resourceType();

    return this.resources().filter((resource) => {
      const matchesTitle = resource.title.toLowerCase().includes(title);
      const matchesCategory = !category || resource.category.id === category;
      const matchesTag = !tag || resource.tags.some((item) => item.id === tag);
      const matchesType = !type || resource.resourceType.id === type;

      return matchesTitle && matchesCategory && matchesTag && matchesType;
    });
  });

  loadResources(): void {
    if (this.loading()) return;

    this.loading.set(true);
    this.error.set(false);

    this.http.get<{ data: Resource[] }>('/api/resources').subscribe({
      next: ({ data }) => {
        this.items.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.error.set(true);
        this.loading.set(false);
      },
    });
  }

  getResource(id: string) {
    return this.http
      .get<{ data: Resource }>(`/api/resources/${encodeURIComponent(id)}`)
      .pipe(map(({ data }) => data));
  }

  saveResource(details: ResourceInput, id?: string) {
    const context = new HttpContext().set(HANDLE_EXPIRED_SESSION, true);
    const request = id
      ? this.http.put<{ data: Resource }>(`/api/resources/${id}`, details, { context })
      : this.http.post<{ data: Resource }>('/api/resources', details, { context });

    return request.pipe(map(({ data }) => data));
  }

  deleteResource(id: string) {
    return this.http.delete(`/api/resources/${id}`).pipe(
      tap(() => this.items.update((items) => items.filter((item) => item.id !== id))),
    );
  }

  saveClassification(collection: Classification, name: string, id?: string) {
    const url = `/api/${collection}`;
    return id
      ? this.http.patch<{ data: NamedItem }>(`${url}/${id}`, { name })
      : this.http.post<{ data: NamedItem }>(url, { name });
  }

  deleteClassification(collection: Classification, id: string) {
    return this.http.delete(`/api/${collection}/${id}`);
  }

  loadClassifications(): void {
    if (this.classificationsLoading()) return;
    this.classificationsLoading.set(true);
    this.classificationsError.set(false);

    forkJoin({
      categories: this.http.get<{ data: NamedItem[] }>('/api/categories'),
      tags: this.http.get<{ data: NamedItem[] }>('/api/tags'),
      resourceTypes: this.http.get<{ data: NamedItem[] }>('/api/resource-types'),
    }).pipe(
      finalize(() => this.classificationsLoading.set(false)),
    ).subscribe({
      next: ({ categories, tags, resourceTypes }) => {
        this.categories.set(categories.data);
        this.tags.set(tags.data);
        this.resourceTypes.set(resourceTypes.data);
        if (!categories.data.some(({ id }) => id === this.category())) this.category.set('');
        if (!tags.data.some(({ id }) => id === this.tag())) this.tag.set('');
        if (!resourceTypes.data.some(({ id }) => id === this.resourceType())) this.resourceType.set('');
      },
      error: () => this.classificationsError.set(true),
    });
  }

  search(value: string): void {
    this.searchText.set(value.trim());
  }

  clearFilters(): void {
    this.searchText.set('');
    this.category.set('');
    this.tag.set('');
    this.resourceType.set('');
  }
}
