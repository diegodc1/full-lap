import { Component, computed, input } from '@angular/core';
import { RouterModule } from '@angular/router';
import {
  categoryImage,
  categoryImageSrcset,
  fallbackCategoryImage,
  GENERIC_CATEGORY_IMAGE,
} from '../../../../shared/pipes/category-image.pipe';

@Component({
  selector: 'app-card-category',
  standalone: true,
  imports: [RouterModule],
  templateUrl: './card-category.component.html',
  styleUrl: './card-category.component.scss'
})
export class CardCategoryComponent {
  readonly name = input.required<string>();
  readonly categoryKey = input.required<string>();
  readonly imageUrl = input<string | null | undefined>(null);
  readonly color = input<string | null | undefined>(null);

  readonly photo = computed(() => categoryImage(this.categoryKey(), this.imageUrl()) || GENERIC_CATEGORY_IMAGE);
  readonly srcset = computed(() => categoryImageSrcset(this.categoryKey(), this.imageUrl()));
  readonly onPhotoError = (event: Event) => fallbackCategoryImage(event, this.categoryKey(), this.imageUrl());
}
