import { CommonModule } from '@angular/common';
import { Component, OnInit, OnDestroy } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { CardWatchComponent } from "./components/card-watch/card-watch.component";
import { SessionRowComponent } from './components/session-row/session-row.component';
import { CircuitPanelComponent } from './components/circuit-panel/circuit-panel.component';
import { RaceResultComponent } from './components/race-result/race-result.component';
import { RaceMapComponent } from './components/race-map/race-map.component';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { RaceEvent } from '../../models/event.model';
import { EventService } from '../../services/event.service';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { formatDateInfo, formatTime, formatCountdown, isPastDay } from '../../utils/date.utils';
import { firstSessionTime, ScheduleDay, scheduleDaysOf } from '../../utils/schedule.utils';
import { SessionRes } from '../../models/session.model';
import { SessionService } from '../../services/session.service';
import { PrefetchService } from '../../core/prefetch/prefetch.service';
import { raceEventKey, raceSessionsKey } from './race.prefetch';
import { Transmission } from '../../models/transmission.model';
import { SeoService } from '../../core/services/seo.service';
import { NOT_FOUND_PAGE, raceDescription, raceTitle } from '../../core/services/seo-text';
import { HttpErrorResponse } from '@angular/common/http';
import { WeatherService, WeatherData } from '../../services/weather.service';
import { trigger, transition, style, animate } from '@angular/animations';
import { ReactiveFormsModule } from '@angular/forms';
import { RaceAlertService } from '../../services/race-alert.service';
import { ToastModule } from 'primeng/toast';
import { ButtonModule } from 'primeng/button';
import { MessageService } from 'primeng/api';
import {
  CategoryImagePipe,
  CategoryImageSrcsetPipe,
  fallbackCategoryImage,
  GENERIC_CATEGORY_IMAGE,
} from '../../shared/pipes/category-image.pipe';
import { SectionHeaderComponent } from '../../shared/ui/section-header/section-header.component';
import { GroupHeaderComponent } from '../../shared/ui/group-header/group-header.component';
import { CountryFlagComponent } from '../../shared/ui/country-flag/country-flag.component';
import { circuitPlace, hasValidCoordinates } from '../../utils/circuit.utils';




@Component({
  selector: 'app-race',
  standalone: true,
  imports: [CommonModule, CardWatchComponent, ProgressSpinnerModule, ReactiveFormsModule, ToastModule, ButtonModule, CategoryImagePipe, CategoryImageSrcsetPipe, SectionHeaderComponent, GroupHeaderComponent, SessionRowComponent, CircuitPanelComponent, RaceResultComponent, RaceMapComponent, CountryFlagComponent, RouterLink],
  templateUrl: './race.component.html',
  styleUrl: './race.component.scss',
  providers: [MessageService],
  animations: [
    trigger('toggleRaceAlert', [
      transition(':enter', [
        style({opacity: 0, transform: 'translateY(-12px)', maxHeight: 0}),
        animate('300ms ease-out', style({opacity: 1, transform: 'translateY(0)', maxHeight: '500px'}))
      ]),
      transition(':leave', [
        animate('50ms ease-in', style({opacity: 0, transform: 'translateY(-12px)', maxHeight: 0}))
      ])
    ])
  ]
})
export class RaceComponent implements OnInit, OnDestroy {
  id = '';
  slug = '';
  readonly alertTimes = [
    { value: '180', label: '3 horas antes' },
    { value: '120', label: '2 horas antes' },
    { value: '60', label: '1 hora antes' },
    { value: '30', label: '30 minutos antes' },
    { value: '15', label: '15 minutos antes' },
    { value: '5', label: '5 minutos antes' }
  ];
  readonly alertTypes = [
    { value: 'false', label: 'Individual (Somente para esta corrida)' },
    { value: 'true', label: 'Categoria (Para todas as corridas desta categoria)' }
  ];
  readonly genericImage = GENERIC_CATEGORY_IMAGE;
  race: RaceEvent | undefined;

  get racePlace(): string {
    const race = this.race;
    return circuitPlace({
      city: race?.city || race?.circuit?.city,
      country: race?.country || race?.circuit?.country,
    });
  }

  get raceLocation(): { latitude: number; longitude: number; approximate: boolean } | null {
    const race = this.race;
    if (!race) return null;
    if (hasValidCoordinates(race.circuit?.latitude, race.circuit?.longitude)) {
      return { latitude: race.circuit!.latitude!, longitude: race.circuit!.longitude!, approximate: false };
    }
    if (hasValidCoordinates(race.latitude, race.longitude)) {
      return { latitude: race.latitude!, longitude: race.longitude!, approximate: race.approximate !== false };
    }
    return null;
  }

  onPhotoError(event: Event): void {
    fallbackCategoryImage(event, this.race?.category?.categoryShort, this.race?.category?.imageUrl);
  }
  listSessions: SessionRes[] | undefined;
  scheduleDays: ScheduleDay[] = [];
  mapTransmission: Map<string, Transmission> = new Map();
  mapTransmissionArray: { name: string, transmission: Transmission }[] = [];
  sessionsLoaded: boolean = false;
  alertForm!: FormGroup; 

  eventDayInitial: string = '';
  eventDayFinal: string = '';
  eventMonth: string = '';
  eventYear: string = '';

  // Race alert properties
  showAlertBox: boolean = false;

  // Countdown timer properties
  countdownTarget: Date | null = null;
  countdownDisplay: string = '';
  countdownInterval: any;
  showCountdown: boolean = false;

  // Weather properties
  weatherData: WeatherData | null = null;
  weatherLoading: boolean = false;
  showWeather: boolean = false;

  // Race status
  isRacePast: boolean = false;

  userEmail: string = '';

  formatDateInfo = formatDateInfo;
  formatTime = formatTime;

  constructor(
    private route: ActivatedRoute,
    private eventService: EventService,
    private sessionService: SessionService,
    private raceAlertService: RaceAlertService,
    private seoService: SeoService,
    private weatherService: WeatherService,
    private sanitizer: DomSanitizer,
    private fb: FormBuilder, 
    private messageService: MessageService,
    private prefetch: PrefetchService,
  ) {
    this.route.paramMap.subscribe(params => {
      this.slug = params.get('slug') ?? '';
      console.log('Route params:', { slug: this.slug})
    });
  }

  ngOnInit(): void {
    window.scrollTo(0, 0);
    this.loadRaceData();
    this.initializerRaceAlertForm();
  }

  initializerRaceAlertForm(): void {
    this.alertForm = this.fb.group({
      email: ['', Validators.required],
      time: ['', Validators.required],
      allRaces: ['', Validators.required],
    })
  }

  loadRaceData() {
    this.prefetch.take(raceEventKey(this.slug), () => this.eventService.getEventBySlug(this.slug)).subscribe({
      next: (value) => {
        this.id = value.id;
        this.race = value;
        this.isRacePast = isPastDay(value.dateFinal);
        this.eventDayInitial = formatDateInfo(value.dateInitial, 'day')
        this.eventDayFinal = formatDateInfo(value.dateFinal, 'day')
        this.eventMonth = formatDateInfo(value.dateFinal, 'monthLong').toLowerCase()
        this.eventYear = formatDateInfo(value.dateFinal, 'year')
        
        this.loadWeatherData();
        
        this.seoService.setPage({
          title: raceTitle(value),
          description: raceDescription(value),
          path: this.seoService.currentPath(),
          image: value.circuit?.photoUrl || value.circuit?.layoutImageUrl,
        });
         this.loadSessions();
      }, 
      error: (err) => {
         console.error("Não foi possível buscar os dados da corrida")
         if (err instanceof HttpErrorResponse && err.status === 404) {
           this.seoService.setPage({ ...NOT_FOUND_PAGE, path: this.seoService.currentPath(), robots: 'noindex' });
         }
       } 
     });
  }

  loadSessions() {
    this.prefetch.take(raceSessionsKey(this.slug), () => this.sessionService.getAllSessionsByEventId(this.id)).subscribe({
        next: (value) => {
          this.listSessions = value;
          this.scheduleDays = scheduleDaysOf(value);
          this.createMapTransmissions(this.listSessions);
          this.setupCountdown();
          this.sessionsLoaded = true;
        },
        error: (err) => {
          console.error("Erro ao busca lista de sessões  a corrida", err)
          this.sessionsLoaded = true;
        }
    })
  }

  createMapTransmissions(sessions: SessionRes[]) {
    const transmissionMap = new Map<string, Transmission>();

    sessions.forEach(session => {
      session.transmissions.forEach(transmission => {
        const isValidTransmission = !transmission.name.toLowerCase().includes('sem transmissão') &&
                                   !transmission.name.toLowerCase().includes('sem transmissao') 
        
        if (isValidTransmission && !transmissionMap.has(transmission.name)) {
          transmissionMap.set(transmission.name, transmission);
        }
      });
    });

    this.mapTransmission = transmissionMap;
    this.mapTransmissionArray = Array.from(transmissionMap.entries()).map(([name, transmission]) => ({
      name,
      transmission
    }));
  }

  ngOnDestroy(): void {
    if (this.countdownInterval) {
      clearInterval(this.countdownInterval);
    }
  }

  private setupCountdown(): void {
    this.countdownTarget = this.getCountdownTargetDate();
    
    if (this.countdownTarget && this.countdownTarget > new Date()) {
      this.showCountdown = true;
      this.updateCountdown();
      this.countdownInterval = setInterval(() => {
        this.updateCountdown();
      }, 1000);
    } else {
      this.showCountdown = false;
    }
  }

  private getCountdownTargetDate(): Date | null {
    const first = firstSessionTime(this.listSessions);
    if (first) {
      return new Date(first);
    }

    if (this.race?.dateInitial) {
      return new Date(this.race.dateInitial);
    }
    
    return null;
  }

  private updateCountdown(): void {
    if (!this.countdownTarget) {
      this.showCountdown = false;
      return;
    }

    const now = new Date();
    const timeDiff = this.countdownTarget.getTime() - now.getTime();

    if (timeDiff <= 0) {
      this.countdownDisplay = 'Evento iniciado!';
      this.showCountdown = false;
      if (this.countdownInterval) {
        clearInterval(this.countdownInterval);
      }
      return;
    }

    this.countdownDisplay = formatCountdown(timeDiff);
  }

  private loadWeatherData(): void {
    console.log('loadWeatherData called');
    console.log('Race data:', this.race);
    
    if (!this.race?.city || !this.race?.country || !this.race?.dateFinal) {
      console.log('Missing required data for weather:', {
        city: this.race?.city,
        country: this.race?.country,
        dateFinal: this.race?.dateFinal
      });
      return;
    }

     if (this.isRacePast) {
       console.log('Race has already happened, skipping weather data');
       this.showWeather = false;
       return;
     }

    this.weatherLoading = true;
    this.showWeather = true;

    const dateString = this.race.dateFinal.slice(0, 10);

    console.log('Weather request params:', { city: this.race.city, country: this.race.country, date: dateString });

    this.weatherService.getWeatherForDate(this.race.city, this.race.country, dateString)
      .subscribe({
        next: (weather) => {
          console.log('Weather data received:', weather);
          this.weatherData = weather;
          this.weatherLoading = false;
        },
        error: (error) => {
          console.error('Erro ao carregar dados meteorológicos:', error);
          this.weatherLoading = false;
          this.showWeather = false;
        }
      });
   }

  public clickRaceAlert() {
    this.showAlertBox = !this.showAlertBox;
  }

  public selectTime(value: string): void {
    this.alertForm.patchValue({
      time: value
    });
  }

  public selectAllRaces(value: string): void {
    this.alertForm.patchValue({
      allRaces: value
    });
  }


  onSubmit(): void {
    if (this.alertForm.invalid) {
      this.alertForm.markAllAsTouched();
      return;
    }
    const alertData = this.alertForm.value;

    this.raceAlertService.createAlert({
      eventId: this.id,
      email: alertData.email, 
      time: alertData.time,
      allRaces: alertData.allRaces,
    }).subscribe({
      next: (response) => {
        this.showSuccess("Alerta criado com sucesso!", "Você receberá um e-mail antes da corrida.");
        this.closeAlert();
      },
      error: (error) => {
        if (error.status === 409) {
          console.log(error)
          this.showWarnError(
            'Não foi possível criar o alerta',
            error.error || 'Alerta já existente'
          );
          return;
        }
        this.showError("Erro ao criar alerta", "Por favor, tente novamente mais tarde.");
        this.showAlertError(error.message);
      }
    })
  }

  closeAlert(): void {
    this.showAlertBox = false;
    this.alertForm.reset();
  }

  showAlertError(message: string): void {
    alert(`Erro ao criar alerta: ${message}`);
  }
   
  getYouTubeVideoId(url: string): string {
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? match[2] : '';
  }

  getSafeUrl(videoUrl: string): SafeResourceUrl {
    const videoId = this.getYouTubeVideoId(videoUrl);
    const embedUrl = `https://www.youtube.com/embed/${videoId}`;
    return this.sanitizer.bypassSecurityTrustResourceUrl(embedUrl);
  }

  
  showSuccess(summary: string, message: string) {
    this.messageService.add({ severity: 'success', summary: summary, detail: message});
  }

  showWarnError(summary: string, message: string) {
    this.messageService.add({ severity: 'warn', summary: summary, detail: message});
  }

  showError(summary: string, message: string) {
    this.messageService.add({ severity: 'error',  summary: summary, detail: message});
  }
}
