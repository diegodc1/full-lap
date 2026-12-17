import { ChangeDetectionStrategy, Component, OnInit, signal } from '@angular/core';
import { CardRaceWeekComponent } from "./components/card-race-week/card-race-week.component";
import { RaceWeekEventRes } from '../../models/event.model';
import { EventService } from '../../services/event.service';
import { CommonModule } from '@angular/common';
import { Session, SessionRes } from '../../models/session.model';
import { formatDateInfo, formatTime, formatWeekRange } from '../../utils/date.utils';
import {RouterLink} from '@angular/router';
import { NewsCardComponent } from '../components/news-card/news-card.component';
import { NewsService } from '../../services/news.service';
import { News } from '../../models/news.model';
import { SectionHeaderComponent } from '../../shared/ui/section-header/section-header.component';
import { FeaturedRaceComponent } from './components/featured-race/featured-race.component';
import { CategoryGridComponent } from '../components/category-grid/category-grid.component';
import { RandomCategoryImageUrlPipe } from '../../shared/pipes/category-image.pipe';

const NEWS_COUNT = 8;

type Featured = { event: RaceWeekEventRes; session: SessionRes };

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CategoryGridComponent, CardRaceWeekComponent, NewsCardComponent, CommonModule, RouterLink, SectionHeaderComponent, FeaturedRaceComponent, RandomCategoryImageUrlPipe],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeComponent implements OnInit {
  readonly listEventsOfWeek = signal<RaceWeekEventRes[]>([]);
  readonly featured = signal<Featured | null>(null);
  weekRange: string = '';
  formatDateInfo = formatDateInfo;
  formatTime = formatTime;
  readonly news = signal<News[]>([]);

  readonly isLoading = signal(true);

  constructor(
    private eventsService: EventService,
    private newsService: NewsService
  ){};

  ngOnInit(): void {
    window.scrollTo(0, 0);
    this.loadListEventsOfWeek();
    this.loadNews();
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
        this.featured.set(this.findNextSession(value));
        this.isLoading.set(false);
      },
      error: (err) => {
        console.log("Não foi possível buscar as corridas da semana")
        this.isLoading.set(false);
      }
    });

    this.weekRange = formatWeekRange(dateInitial, dateFinal);
  }

  loadNews(): void {
    this.newsService.getAllNews(NEWS_COUNT)
      .subscribe({
        next: (news) => this.news.set(news.slice(0, NEWS_COUNT)),
        error: () => this.news.set([])
    });
  }

  private findNextSession(events: RaceWeekEventRes[]): Featured | null {
    const now = Date.now();
    const time = (session: SessionRes) => new Date(session.datetime).getTime();
    return events
      .flatMap(event => (event.sessions ?? []).map(session => ({ event, session })))
      .filter(({ session }) => time(session) > now)
      .sort((a, b) => time(a.session) - time(b.session))[0] ?? null;
  }

  getRaceSessionTime(event: any): string {
    const raceSession = event.sessions?.find((session: SessionRes) => session.sessionType === 'RACE');
    return raceSession ? raceSession.datetime : event.dateFinal;
  }
}
