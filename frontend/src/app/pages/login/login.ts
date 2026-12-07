import { Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import { AuthService } from '../../services/auth.service';
import { formMessage } from '../../services/api-error';
import { readResourceDraft } from '../../services/resource-draft';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  private auth = inject(AuthService);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);
  private query = inject(ActivatedRoute).snapshot.queryParamMap;
  registered = this.query.get('registered') === '1';
  expired = this.query.get('expired') === '1';
  saving = false;
  error = '';

  form = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
  });

  onSubmit(): void {
    if (this.saving) return;
    this.error = '';

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving = true;
    this.auth.login(this.form.getRawValue()).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.saving = false),
    ).subscribe({
      next: ({ data }) => {
        const draft = readResourceDraft(data.user.id);
        if (draft) {
          const path = draft.resourceId ? ['/resources', draft.resourceId, 'edit'] : ['/resources/new'];
          this.router.navigate(path);
        } else {
          this.router.navigate(['/home']);
        }
      },
      error: (error) => this.error = formMessage(this.form, error, 'Could not sign in. Try again.'),
    });
  }
}
