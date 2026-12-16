import { Component, DestroyRef, Input, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  CategoryImagePipe,
  CategoryImageSrcsetPipe,
  fallbackCategoryImage,
  GENERIC_CATEGORY_IMAGE,
} from '../../../../shared/pipes/category-image.pipe';
import { formatCountdown, formatDateInfo, formatTime } from '../../../../utils/date.utils';

@Component({
  selector: 'app-featured-race',
  standalone: true,
  imports: [RouterLink, CategoryImagePipe, CategoryImageSrcsetPipe],
  templateUrl: './featured-race.component.html',
  styleUrl: './featured-race.component.scss'
})
export class FeaturedRaceComponent implements OnInit {
  @Input({ required: true }) session = '';
  @Input({ required: true }) race = '';
  @Input({ required: true }) category = '';
  @Input({ required: true }) categoryShort = '';
  @Input() imageUrl: string | null | undefined = null;
  @Input({ required: true }) slug = '';
  @Input({ required: true }) datetime = '';

  readonly genericImage = GENERIC_CATEGORY_IMAGE;
  readonly onPhotoError = (event: Event) => fallbackCategoryImage(event, this.categoryShort, this.imageUrl);
  readonly countdown = signal('');
  private readonly destroyRef = inject(DestroyRef);

  get when(): string {
    const weekday = formatDateInfo(this.datetime, 'weekday').slice(0, 3);
    return `${weekday}., ${formatDateInfo(this.datetime, 'full').slice(0, 5)} às ${formatTime(this.datetime)}`;
  }

  ngOnInit(): void {
    const tick = () => this.countdown.set(formatCountdown(new Date(this.datetime).getTime() - Date.now()));
    tick();
    const timer = setInterval(tick, 1000);
    this.destroyRef.onDestroy(() => clearInterval(timer));
  }
}
