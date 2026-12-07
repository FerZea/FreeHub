import { Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';

import { User } from '../../interfaces/user.interface';
import { apiMessage, formMessage } from '../../services/api-error';
import { AuthService } from '../../services/auth.service';
import { UsersService } from '../../services/users.service';

@Component({
  selector: 'app-admin-users',
  imports: [ReactiveFormsModule],
  templateUrl: './admin-users.html',
  styleUrl: './admin-panel.css',
})
export class AdminUsers implements OnInit {
  private service = inject(UsersService);
  private auth = inject(AuthService);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);

  users: User[] = [];
  loading = true;
  saving = false;
  loadError = '';
  error = '';
  editing = false;
  editingId?: string;
  pendingDelete?: User;

  form = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(3), Validators.maxLength(80)],
    }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email, Validators.maxLength(254)],
    }),
    role: new FormControl<User['role']>('user', { nonNullable: true }),
    password: new FormControl('', { nonNullable: true }),
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.loadError = '';
    this.service.list().pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.loading = false),
    ).subscribe({
      next: (users) => this.users = users,
      error: (error) => this.loadError = apiMessage(error, 'Could not load users.'),
    });
  }

  edit(user?: User): void {
    this.pendingDelete = undefined;
    this.error = '';
    this.editing = true;
    this.editingId = user?.id;
    this.form.controls.password.setValidators(user
      ? []
      : [Validators.required, Validators.minLength(8), Validators.maxLength(128)]);
    this.form.reset({
      name: user?.name ?? '',
      email: user?.email ?? '',
      role: user?.role ?? 'user',
      password: '',
    });
  }

  cancelEdit(): void {
    this.editing = false;
    this.editingId = undefined;
    this.error = '';
    this.form.reset();
  }

  save(): void {
    if (this.saving || !this.editing) return;
    this.error = '';
    this.form.controls.name.setValue(this.form.controls.name.value.trim());
    this.form.controls.email.setValue(this.form.controls.email.value.trim());
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { password, ...details } = this.form.getRawValue();
    this.saving = true;
    this.service.save(details, password, this.editingId).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.saving = false),
    ).subscribe({
      next: (user) => {
        this.auth.updateProfile(user);
        this.cancelEdit();
        if (user.id === this.auth.user()?.id && user.role !== 'admin') {
          this.router.navigate(['/home']);
        } else {
          this.load();
        }
      },
      error: (error) => this.error = formMessage(this.form, error, 'Could not save this account.'),
    });
  }

  askToDelete(user: User): void {
    this.cancelEdit();
    this.pendingDelete = user;
  }

  cancelDelete(): void {
    this.pendingDelete = undefined;
    this.error = '';
  }

  remove(): void {
    if (!this.pendingDelete || this.saving) return;
    const id = this.pendingDelete.id;
    this.error = '';
    this.saving = true;
    this.service.delete(id).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.saving = false),
    ).subscribe({
      next: () => {
        this.cancelDelete();
        if (id === this.auth.user()?.id) {
          this.auth.logout();
          this.router.navigate(['/login']);
        } else {
          this.load();
        }
      },
      error: (error) => this.error = apiMessage(error, 'Could not delete this account.'),
    });
  }
}
