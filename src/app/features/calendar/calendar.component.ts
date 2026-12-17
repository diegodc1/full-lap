import { ChangeDetectionStrategy, Component, OnInit, computed, signal } from '@angular/core';
import { CardModule } from 'primeng/card';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { formatDateInfo, formatTime } from '../../utils/date.utils';
import { SessionCalendar } from '../../models/session.model';
import { SessionService } from '../../services/session.service';
import { EventService } from '../../services/event.service';
import { EventsCalendar } from '../../models/event.model';
import {
  CategoryImagePipe,
  CategoryImageSrcsetPipe,
  fallbackCategoryImage,
  GENERIC_CATEGORY_IMAGE,
  randomCategoryImageUrl,
} from '../../shared/pipes/category-image.pipe';
import { CategoryService } from '../../services/category.service';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { SectionHeaderComponent } from '../../shared/ui/section-header/section-header.component';
import { GroupHeaderComponent } from '../../shared/ui/group-header/group-header.component';
import { circuitPlace } from '../../utils/circuit.utils';

interface Evento {
  id: number;
  titulo: string;
  categoria: string;
  local: string;
  data: string;
  cor: string;
  circuit: Circuit;
}

interface Periodo {
  intervalo: string;
  eventos: Evento[];
}

interface Circuit {
  path: string;
}

@Component({
  selector: 'app-calendar',
  imports: [CardModule, CommonModule, RouterModule, ProgressSpinnerModule, CategoryImagePipe, CategoryImageSrcsetPipe, SectionHeaderComponent, GroupHeaderComponent],
  standalone: true,
  templateUrl: './calendar.component.html',
  styleUrl: './calendar.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CalendarComponent implements OnInit{

  listSessionsCalendar: SessionCalendar[] | undefined;
  readonly listEventsPerWeek = signal<EventsCalendar[] | undefined>(undefined);
  calendarReady = false;
  categoriasLegenda: { nome: string; cor: string }[] = [];
  currentMonthSelected: string = '';
  readonly isLoading = signal(true);
  formatDateInfo = formatDateInfo;
  place = circuitPlace;
  formatTime = formatTime;

  currentMonthDate!: Date;
  currentMonthLabel: string = '';
  readonly genericImage = GENERIC_CATEGORY_IMAGE;

  constructor(
    private sessionsService: SessionService,
    private eventsService: EventService,
    private categoryService: CategoryService
  ){}

  ngOnInit(): void {
    window.scrollTo(0, 0);
    this.categoryService.load();
    this.currentMonthDate = new Date();
    this.updateMonthLabel();
    this.loadEventsByMonth(this.currentMonthDate);
  }

  private readonly categoryPhotos = computed(() => new Map(
    this.categoryService.categories().map(c => [c.categoryShort, randomCategoryImageUrl(c)])));

  categoryImageUrl(categoryShort: string): string | null | undefined {
    return this.categoryPhotos().get(categoryShort);
  }

  onPhotoError(event: Event, categoryShort: string): void {
    fallbackCategoryImage(event, categoryShort, this.categoryImageUrl(categoryShort));
  }

  changeMonth(step: number) {
    this.currentMonthDate = new Date(
      this.currentMonthDate.getFullYear(),
      this.currentMonthDate.getMonth() + step,
      1
    );

    this.updateMonthLabel();
    this.loadEventsByMonth(this.currentMonthDate);
  }

  updateMonthLabel() {
    this.currentMonthLabel = this.currentMonthDate.toLocaleDateString('pt-BR', {
      month: 'long',
      year: 'numeric'
    });
  }


  loadEventsByMonth(date: Date) {
    this.isLoading.set(true);
    const firstDayOfMonth = new Date(date.getFullYear(), date.getMonth(), 1);
    const lastDayOfMonth = new Date(date.getFullYear(), date.getMonth() + 1, 0);

    const dateInic = firstDayOfMonth.toISOString().split('T')[0];
    const dateFinal = lastDayOfMonth.toISOString().split('T')[0];

    this.currentMonthSelected = firstDayOfMonth.toLocaleDateString('pt-BR', {
      month: 'long'
    });

    this.eventsService.getAllEventsPerWeekByDate(dateInic, dateFinal).subscribe({
      next: (events) => {
        this.listEventsPerWeek.set(events);
        this.isLoading.set(false);
        console.log('✅ Eventos recebidos:', events);
      },
      error: (err) => {
        console.error('❌ Erro ao buscar eventos:', err);
        this.listEventsPerWeek.set([]);
        this.isLoading.set(false);
      }
    });
  }

  
  parseDate(datetime: string): string {
    return datetime.split('T')[0];
  }

  raceCount(week: EventsCalendar): string {
    return week.events.length === 1 ? '1 corrida' : `${week.events.length} corridas`;
  }

  isCurrentWeek(week: EventsCalendar): boolean {
    const now = new Date();
    const end = new Date(week.dateFinal);
    end.setHours(23, 59, 59);
    return new Date(week.dateInic) <= now && now <= end;
  }
}
