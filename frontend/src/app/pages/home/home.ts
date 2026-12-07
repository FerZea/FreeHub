import { Component, computed, inject, OnInit } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ResourceCard } from '../../components/resource-card/resource-card';
import { ResourcesService } from '../../services/resources.service';

@Component({
  selector: 'app-home',
  imports: [RouterLink, ResourceCard],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home implements OnInit {
  private catalog = inject(ResourcesService);

  adminAccessDenied = inject(ActivatedRoute).snapshot.queryParamMap.get('access') === 'admin';
  resources = this.catalog.filteredResources;
  allResources = this.catalog.resources;
  resourceTypes = this.catalog.resourceTypes;
  resourceType = this.catalog.resourceType;
  loading = this.catalog.loading;
  error = this.catalog.error;
  classificationsError = this.catalog.classificationsError;

  categoryName = computed(() =>
    this.catalog.categories().find((item) => item.id === this.catalog.category())?.name,
  );
  tagName = computed(() =>
    this.catalog.tags().find((item) => item.id === this.catalog.tag())?.name,
  );

  ngOnInit(): void {
    this.catalog.loadResources();
    if (this.classificationsError()) this.catalog.loadClassifications();
  }

  retry(): void {
    if (this.error()) this.catalog.loadResources();
    if (this.classificationsError()) this.catalog.loadClassifications();
  }

  filterType(value: string): void {
    this.catalog.resourceType.set(value);
  }

  clearFilters(): void {
    this.catalog.clearFilters();
  }
}
