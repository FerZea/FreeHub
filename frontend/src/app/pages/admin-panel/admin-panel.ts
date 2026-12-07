import { Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import { NamedItem } from '../../interfaces/resource.interface';
import { apiMessage, formMessage } from '../../services/api-error';
import { Classification, ResourcesService } from '../../services/resources.service';
import { AdminUsers } from './admin-users';

const tabs = ['Users', 'Resources', 'Categories', 'Tags', 'Resource types'] as const;
type Tab = typeof tabs[number];
const classifications: Partial<Record<Tab, Classification>> = {
  Categories: 'categories',
  Tags: 'tags',
  'Resource types': 'resource-types',
};

@Component({
  selector: 'app-admin-panel',
  imports: [RouterLink, ReactiveFormsModule, AdminUsers],
  templateUrl: './admin-panel.html',
  styleUrl: './admin-panel.css',
})
export class AdminPanel implements OnInit {
  private catalog = inject(ResourcesService);
  private destroyRef = inject(DestroyRef);

  resources = this.catalog.resources;
  resourcesLoading = this.catalog.loading;
  resourcesError = this.catalog.error;
  classificationsError = this.catalog.classificationsError;
  classificationsLoading = this.catalog.classificationsLoading;
  tabs = tabs;
  activeTab: Tab = 'Resources';
  name = new FormControl('', {
    nonNullable: true, validators: [Validators.required, Validators.maxLength(80)],
  });
  classificationForm = new FormGroup({ name: this.name });
  editing = false;
  editingId?: string;
  pendingDelete?: NamedItem;
  saving = false;
  error = '';

  ngOnInit(): void {
    this.catalog.loadResources();
  }

  changeTab(tab: Tab): void {
    this.activeTab = tab;
    this.cancelEdit();
    this.pendingDelete = undefined;
  }

  collection(): Classification | undefined {
    return classifications[this.activeTab];
  }

  classificationItems(collection: Classification): NamedItem[] {
    if (collection === 'categories') return this.catalog.categories();
    if (collection === 'tags') return this.catalog.tags();
    return this.catalog.resourceTypes();
  }

  edit(item?: NamedItem): void {
    this.pendingDelete = undefined;
    this.error = '';
    this.editing = true;
    this.editingId = item?.id;
    this.name.reset(item?.name ?? '');
  }

  cancelEdit(): void {
    this.error = '';
    this.editing = false;
    this.editingId = undefined;
    this.name.reset();
  }

  save(): void {
    const collection = this.collection();
    if (!collection || this.saving) return;

    this.name.setValue(this.name.value.trim());
    this.error = '';
    if (this.name.invalid) {
      this.name.markAsTouched();
      return;
    }

    this.saving = true;
    this.catalog.saveClassification(collection, this.name.value, this.editingId).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.saving = false),
    ).subscribe({
      next: () => {
        this.cancelEdit();
        this.catalog.loadClassifications();
        this.catalog.loadResources();
      },
      error: (error) => this.error = formMessage(
        this.classificationForm, error, 'Could not save this item. Try again.',
      ),
    });
  }

  askToDelete(id: string, name: string): void {
    this.cancelEdit();
    this.pendingDelete = { id, name };
  }

  cancelDelete(): void {
    this.pendingDelete = undefined;
    this.error = '';
  }

  remove(): void {
    if (!this.pendingDelete || this.saving) return;
    this.error = '';
    this.saving = true;
    const collection = this.collection();
    const id = this.pendingDelete.id;
    const request = collection
      ? this.catalog.deleteClassification(collection, id)
      : this.catalog.deleteResource(id);

    request.pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.saving = false),
    ).subscribe({
      next: () => {
        this.cancelDelete();
        if (collection) this.catalog.loadClassifications();
      },
      error: (error) => this.error = apiMessage(error, 'Could not delete this item. Try again.'),
    });
  }

  reload(): void {
    if (this.collection()) this.catalog.loadClassifications();
    else this.catalog.loadResources();
  }
}
