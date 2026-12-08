import { Component, inject, OnInit } from '@angular/core';
import { CategoryService } from '../../../services/category.service';
import { CardCategoryComponent } from '../../home/components/card-category/card-category.component';

/** Every public category as a photo card, with loading and error states. Projected content becomes the last tile. */
@Component({
  selector: 'app-category-grid',
  standalone: true,
  imports: [CardCategoryComponent],
  templateUrl: './category-grid.component.html',
  styleUrl: './category-grid.component.scss'
})
export class CategoryGridComponent implements OnInit {
  readonly categoryService = inject(CategoryService);

  ngOnInit(): void {
    this.categoryService.load();
  }
}
