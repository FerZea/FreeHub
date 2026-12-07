import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, finalize, of, switchMap } from 'rxjs';

import { ResourceComments } from '../../components/resource-comments/resource-comments';
import { Resource } from '../../interfaces/resource.interface';
import { apiMessage } from '../../services/api-error';
import { AuthService } from '../../services/auth.service';
import { ResourcesService } from '../../services/resources.service';

@Component({
  selector: 'app-resource-detail',
  imports: [RouterLink, DatePipe, ResourceComments],
  templateUrl: './resource-detail.html',
  styleUrl: './resource-detail.css',
})
export class ResourceDetail implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private catalog = inject(ResourcesService);
  private auth = inject(AuthService);
  private destroyRef = inject(DestroyRef);

  resource: Resource | undefined;
  loading = true;
  error = '';
  imageFailed = false;
  confirmingDelete = false;
  deleting = false;
  deleteError = '';
  user = this.auth.user;

  ngOnInit(): void {
    this.route.paramMap
      .pipe(
        switchMap((params) => {
          this.loading = true;
          this.error = '';
          this.imageFailed = false;
          this.confirmingDelete = false;
          this.deleteError = '';

          return this.catalog.getResource(params.get('id') ?? '').pipe(
            catchError((error: HttpErrorResponse) => {
              this.error =
                error.status === 400 || error.status === 404
                  ? 'Resource not found.'
                  : 'Could not load this resource.';
              return of(undefined);
            }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((resource) => {
        this.resource = resource;
        this.loading = false;
      });
  }

  remove(id: string): void {
    if (this.deleting) return;
    this.deleteError = '';
    this.deleting = true;
    this.catalog.deleteResource(id).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.deleting = false),
    ).subscribe({
      next: () => this.router.navigate(['/home']),
      error: (error) => this.deleteError = apiMessage(error, 'Could not delete the resource. Try again.'),
    });
  }
}
