import { Component } from '@angular/core';
import { SectionHeaderComponent } from '../../../shared/ui/section-header/section-header.component';
import { CategoryGridComponent } from '../../components/category-grid/category-grid.component';

@Component({
  selector: 'app-category-list',
  standalone: true,
  imports: [SectionHeaderComponent, CategoryGridComponent],
  template: `
    <section class="page">
      <app-section-header [level]="1" heading="Categorias" subtitle="Escolha uma categoria para ver o calendário e a classificação" />
      <app-category-grid />
    </section>
  `,
  styles: `
    .page {
      display: flex;
      flex-direction: column;
      gap: 1.25rem;
      padding-top: 0.5rem;
    }
  `
})
export class CategoryListComponent {}
