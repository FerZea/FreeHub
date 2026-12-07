import { Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl, FormControl, FormGroup, ReactiveFormsModule, ValidationErrors, Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, finalize, of, switchMap } from 'rxjs';

import { AuthService } from '../../services/auth.service';
import { formMessage } from '../../services/api-error';
import { clearResourceDraft, readResourceDraft, saveResourceDraft } from '../../services/resource-draft';
import { ResourcesService } from '../../services/resources.service';

function httpUrl(control: AbstractControl<string>): ValidationErrors | null {
  const value = control.value.trim();
  if (!value) return null;
  if (value.length > 2048) return { urlTooLong: true };
  return /^https?:\/\//i.test(value) && URL.canParse(value) ? null : { httpUrl: true };
}

@Component({
  selector: 'app-resource-form',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './resource-form.html',
  styleUrl: './resource-form.css',
})
export class ResourceForm implements OnInit {
  private catalog = inject(ResourcesService);
  private auth = inject(AuthService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);

  categories = this.catalog.categories;
  resourceTypes = this.catalog.resourceTypes;
  tags = this.catalog.tags;
  classificationsError = this.catalog.classificationsError;
  classificationsLoading = this.catalog.classificationsLoading;

  id: string | null = null;
  error = '';
  loading = false;
  unavailable = false;
  saving = false;

  form = new FormGroup({
    title: new FormControl('', {
      nonNullable: true, validators: [Validators.required, Validators.maxLength(160)],
    }),
    url: new FormControl('', { nonNullable: true, validators: [Validators.required, httpUrl] }),
    description: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(5000)] }),
    categoryId: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    resourceTypeId: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    tagIds: new FormControl<string[]>([], { nonNullable: true }),
    imageUrl: new FormControl('', { nonNullable: true, validators: [httpUrl] }),
  });

  ngOnInit(): void {
    this.route.paramMap.pipe(
      switchMap((params) => {
        this.id = params.get('id');
        this.loading = Boolean(this.id);
        this.error = '';
        this.unavailable = false;
        this.form.reset();
        if (!this.id) return of(null);
        return this.catalog.getResource(this.id).pipe(
          catchError((error) => {
            this.unavailable = true;
            this.error = error.status === 404 || error.status === 400
              ? 'Resource not found.' : 'Could not load this resource.';
            return of(null);
          }),
        );
      }),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe((resource) => {
      this.loading = false;
      const user = this.auth.user();
      if (this.unavailable || !user) return;

      if (resource) {
        if (user.role !== 'admin' && user.id !== resource.author?.id) {
          this.unavailable = true;
          this.error = 'You can only edit your own resources.';
          return;
        }
        this.form.setValue({
          title: resource.title,
          url: resource.url,
          description: resource.description ?? '',
          categoryId: resource.category.id,
          resourceTypeId: resource.resourceType.id,
          tagIds: resource.tags.map(({ id }) => id),
          imageUrl: resource.imageUrl ?? '',
        });
      }

      const draft = readResourceDraft(user.id);
      if (draft?.resourceId === this.id) this.form.setValue(draft.values);
    });
  }

  toggleTag(id: string, checked: boolean): void {
    const control = this.form.controls.tagIds;
    control.setValue(checked ? [...control.value, id] : control.value.filter((tag) => tag !== id));
  }

  reloadClassifications(): void {
    this.catalog.loadClassifications();
  }

  discardDraft(): void {
    const user = this.auth.user();
    if (user) clearResourceDraft(user.id, this.id);
  }

  onSubmit(): void {
    if (this.loading || this.unavailable || this.saving) return;
    if (this.classificationsLoading() || this.classificationsError()) return;
    this.error = '';
    this.form.controls.title.setValue(this.form.controls.title.value.trim());
    this.form.controls.url.setValue(this.form.controls.url.value.trim());
    this.form.controls.imageUrl.setValue(this.form.controls.imageUrl.value.trim());

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const user = this.auth.user();
    if (!user) {
      this.router.navigate(['/login']);
      return;
    }
    const resourceId = this.id;
    const values = this.form.getRawValue();
    this.saving = true;
    this.catalog.saveResource(values, resourceId ?? undefined).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.saving = false),
    ).subscribe({
      next: (resource) => {
        clearResourceDraft(user.id, resourceId);
        this.router.navigate(['/resources', resource.id]);
      },
      error: (error) => {
        if (error.status === 401) {
          saveResourceDraft(user.id, { resourceId, values });
          this.router.navigate(['/login'], { queryParams: { expired: '1' } });
        } else {
          this.error = formMessage(this.form, error, 'Could not save the resource. Try again.');
        }
      },
    });
  }
}
