import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  CategoryImagePipe,
  CategoryImageSrcsetPipe,
  fallbackCategoryImage,
  GENERIC_CATEGORY_IMAGE,
} from '../../../../shared/pipes/category-image.pipe';
import { CountryFlagComponent } from '../../../../shared/ui/country-flag/country-flag.component';

@Component({
  selector: 'app-card-race-week',
  standalone: true,
  imports: [RouterLink, CategoryImagePipe, CategoryImageSrcsetPipe, CountryFlagComponent],
  templateUrl: './card-race-week.component.html',
  styleUrl: './card-race-week.component.scss'
})
export class CardRaceWeekComponent {
  @Input({ alias: 'cardRaceId', required: true }) cardRaceId = '0';
  @Input({ alias: 'cardTitle', required: true }) cardTitle = '';
  @Input({ alias: 'cardRaceName', required: true }) cardRaceName = '';
  @Input({ alias: 'cardCircuit', required: true }) cardCircuit = '';
  @Input({ alias: 'cardCountry' }) cardCountry = '';
  @Input({ alias: 'cardTime', required: true }) cardTime = '';
  @Input({ alias: 'cardRaceDay', required: true }) cardRaceDay = '';
  @Input({ alias: 'cardRaceMonth', required: true }) cardRaceMonth = '';
  @Input({ alias: 'cardRaceWeekDay', required: true }) cardRaceWeekDay = '';
  @Input({ alias: 'cardImagePath', required: true }) cardImageCategory = '';
  @Input() cardCategoryImageUrl: string | null | undefined = null;
  @Input() cardCategoryColor: string | null | undefined = null;
  @Input({ alias: 'cardCountryFlagCode', required: true }) cardCountryFlagCode = '';

  readonly genericImage = GENERIC_CATEGORY_IMAGE;
  readonly onPhotoError = (event: Event) => fallbackCategoryImage(event, this.cardImageCategory, this.cardCategoryImageUrl);
}
