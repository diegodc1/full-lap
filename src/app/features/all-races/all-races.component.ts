import { ChangeDetectionStrategy, Component, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { EventService } from '../../services/event.service';
import { RaceWeekEventRes } from '../../models/event.model';
import { formatDateInfo, formatTime } from '../../utils/date.utils';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { CardRaceWeekComponent } from '../home/components/card-race-week/card-race-week.component';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { SectionHeaderComponent } from '../../shared/ui/section-header/section-header.component';
import { RandomCategoryImageUrlPipe } from '../../shared/pipes/category-image.pipe';

@Component({
  selector: 'app-all-races',
  standalone: true,
  imports: [CommonModule, ProgressSpinnerModule, CardRaceWeekComponent, RouterLink, FormsModule, SectionHeaderComponent, RandomCategoryImageUrlPipe],
  templateUrl: './all-races.component.html',
  styleUrl: './all-races.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AllRacesComponent implements OnInit {
  readonly listEventsOfWeek = signal<RaceWeekEventRes[]>([]);
  readonly searchTerm = signal('');
  readonly filteredEvents = computed(() => this.filterEvents(this.listEventsOfWeek(), this.searchTerm()));
  weekDateInit: string = '';
  weekDateFinal: string = '';
  weekDateMonth: string = '';
  weekDateYear: string = '';
  formatDateInfo = formatDateInfo;
  formatTime = formatTime;

  readonly isLoading = signal(true);

  constructor(
    private eventsService: EventService
  ){}

  ngOnInit(): void {
    window.scrollTo(0, 0);
    this.loadListEventsOfWeek();
  }

  loadListEventsOfWeek(): void {
    const today = new Date();

    const dayOfWeek = today.getDay();
    const diffToMonday = dayOfWeek === 0 ? -6 : (1 - dayOfWeek);

    const dateInitial = new Date(today);
    dateInitial.setDate(today.getDate() + diffToMonday);

    const dateFinal = new Date(dateInitial);
    dateFinal.setDate(dateInitial.getDate() + 6);

    const dateInitialStr = dateInitial.toISOString().split('T')[0];
    const dateFinalStr = dateFinal.toISOString().split('T')[0];

    this.eventsService.getEventOfWeekByDate(dateInitialStr, dateFinalStr).subscribe({
      next: (value) => {
        this.listEventsOfWeek.set(value);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.log("Não foi possível buscar as corridas da semana");
        this.isLoading.set(false);
      }
    });

    this.weekDateInit = formatDateInfo(dateInitial.toString(), 'day');
    this.weekDateFinal = formatDateInfo(dateFinal.toString(), 'day');
    this.weekDateYear = String(dateFinal.getFullYear());

    const monthInitial = formatDateInfo(dateInitial.toString(), 'monthLong');
    const monthFinal = formatDateInfo(dateFinal.toString(), 'monthLong');

    if (monthInitial === monthFinal) {
      this.weekDateMonth = monthInitial;
    } else {
      this.weekDateMonth = `${monthInitial} / ${monthFinal}`;
    }
  }

  getRaceSessionTime(event: any): string {
    const raceSession = event.sessions?.find((session: any) => session.sessionType === 'RACE');
    return raceSession ? raceSession.datetime : '00:00';
  }

  searchRaces(event: any): void {
    this.searchTerm.set(event.target.value.toLowerCase());
  }

  private filterEvents(events: RaceWeekEventRes[], term: string): RaceWeekEventRes[] {
    if (!term) return events;
    return events.filter(event =>
      event.category.name.toLowerCase().includes(term) ||
      event.name.toLowerCase().includes(term) ||
      event.circuitName.toLowerCase().includes(term) ||
      event.country.toLowerCase().includes(term)
    );
  }
}