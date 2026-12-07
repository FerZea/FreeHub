import { DatePipe } from '@angular/common';
import { Component, DestroyRef, ElementRef, inject, input, OnInit, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import { Comment } from '../../interfaces/comment.interface';
import { apiMessage } from '../../services/api-error';
import { AuthService } from '../../services/auth.service';
import { CommentsService } from '../../services/comments.service';

@Component({
  selector: 'app-resource-comments',
  imports: [DatePipe, ReactiveFormsModule, RouterLink],
  templateUrl: './resource-comments.html',
  styleUrl: './resource-comments.css',
})
export class ResourceComments implements OnInit {
  private service = inject(CommentsService);
  private auth = inject(AuthService);
  private destroyRef = inject(DestroyRef);

  resourceId = input.required<string>();
  textarea = viewChild<ElementRef<HTMLTextAreaElement>>('textarea');
  user = this.auth.user;
  comments: Comment[] = [];
  text = new FormControl('', {
    nonNullable: true, validators: [Validators.required, Validators.maxLength(2000)],
  });
  editingId?: string;
  deletingId?: string;
  loading = true;
  saving = false;
  listError = '';
  error = '';

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.listError = '';
    this.service.list(this.resourceId()).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.loading = false),
    ).subscribe({
      next: (comments) => this.comments = comments,
      error: () => this.listError = 'Could not load the comments.',
    });
  }

  edit(comment: Comment): void {
    this.editingId = comment.id;
    this.deletingId = undefined;
    this.error = '';
    this.text.setValue(comment.text);
    this.textarea()?.nativeElement.focus();
  }

  cancelEdit(): void {
    this.editingId = undefined;
    this.error = '';
    this.text.reset();
  }

  submit(): void {
    if (this.saving) return;
    this.error = '';
    this.text.setValue(this.text.value.trim());

    if (this.text.invalid) {
      this.text.markAsTouched();
      return;
    }

    this.saving = true;
    const id = this.editingId;
    this.service.save(this.resourceId(), this.text.value, id).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.saving = false),
    ).subscribe({
      next: (saved) => {
        this.comments = id
          ? this.comments.map((comment) => comment.id === id ? saved : comment)
          : [...this.comments, saved];
        this.cancelEdit();
      },
      error: (error) => this.error = apiMessage(error, 'Could not save the comment. Try again.'),
    });
  }

  remove(id: string): void {
    if (this.saving) return;
    this.error = '';
    this.saving = true;
    this.service.delete(id).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.saving = false),
    ).subscribe({
      next: () => {
        this.comments = this.comments.filter((comment) => comment.id !== id);
        this.deletingId = undefined;
        if (this.editingId === id) this.cancelEdit();
      },
      error: (error) => this.error = apiMessage(error, 'Could not delete the comment. Try again.'),
    });
  }
}
