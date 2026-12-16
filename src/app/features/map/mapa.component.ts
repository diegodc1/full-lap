import { CommonModule, DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  HostListener,
  OnInit,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EMPTY, Subject, catchError, switchMap, tap } from 'rxjs';
import {
  MapCategory,
  MapData,
  MapMode,
  MapPinItem,
  MapSelection,
} from '../../models/map.model';
import { MapService } from '../../services/map.service';
import { FlMapComponent, MapRegionClick } from '../../shared/ui/fl-map/fl-map.component';
import {
  buildRegionPaints,
  categoriesForRegion,
  categoryByIdMap,
  circuitPinsFromData,
  racePinsFromData,
  regionRaces,
  safeHexColor,
} from '../../utils/map-geo.utils';
import { MapDetailCardComponent } from './components/map-detail-card/map-detail-card.component';

@Component({
  selector: 'app-mapa',
  standalone: true,
  imports: [CommonModule, FlMapComponent, MapDetailCardComponent],
  templateUrl: './mapa.component.html',
  styleUrls: ['./mapa.component.scss', './mapa-fullscreen.scss', './mapa-rail.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MapaComponent implements OnInit {
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  private readonly mapService = inject(MapService);

  private readonly flMap = viewChild(FlMapComponent);
  private prevBodyOverflow: string | null = null;

  readonly modes: readonly { value: MapMode; label: string }[] = [
    { value: 'circuits', label: 'Circuitos' },
    { value: 'races', label: 'Corridas' },
    { value: 'categories', label: 'Categorias' },
  ];

  readonly currentYear = new Date().getFullYear();
  readonly seasons: readonly number[] = [
    this.currentYear - 1,
    this.currentYear,
    this.currentYear + 1,
  ];

  readonly mode = signal<MapMode>('circuits');
  readonly selectedCategoryIds = signal<ReadonlySet<string>>(new Set());
  readonly season = signal<number>(this.currentYear);
  readonly onlyUpcoming = signal<boolean>(false);
  readonly isFullscreen = signal<boolean>(false);
  readonly sidebarOpen = signal<boolean>(false);

  readonly status = signal<'loading' | 'ready' | 'error'>('loading');
  readonly data = signal<MapData>({ circuits: [], events: [], categories: [] });
  readonly selection = signal<MapSelection | null>(null);

  readonly categories = computed(() => this.data().categories);
  readonly categoriesById = computed(() => categoryByIdMap(this.categories()));
  readonly categoryCountMap = computed(() => {
    const d = this.data();
    const mode = this.mode();
    const byId = new Map<string, number>();

    if (mode === 'circuits') {
      for (const cat of d.categories) {
        byId.set(cat.id, circuitPinsFromData(d, new Set([cat.id])).length);
      }
      return { total: circuitPinsFromData(d, new Set()).length, byId };
    }

    if (mode === 'races') {
      const upcoming = this.onlyUpcoming();
      for (const cat of d.categories) {
        byId.set(cat.id, racePinsFromData(d, new Set([cat.id]), upcoming).length);
      }
      return { total: racePinsFromData(d, new Set(), upcoming).length, byId };
    }

    for (const cat of d.categories) {
      byId.set(cat.id, buildRegionPaints([cat], new Set()).length);
    }
    return { total: buildRegionPaints(d.categories, new Set()).length, byId };
  });
  private readonly seasonLoad$ = new Subject<number>();

  constructor() {
    let initialized = false;
    let prevFullscreen = this.isFullscreen();
    let prevSidebar = this.sidebarOpen();
    let prevDocked = this.selection()?.kind === 'region';
    effect(() => {
      const fullscreen = this.isFullscreen();
      const sidebar = this.sidebarOpen();
      const docked = this.selection()?.kind === 'region';
      if (fullscreen) {
        this.lockBodyScroll();
      } else {
        this.unlockBodyScroll();
      }
      if (initialized && (fullscreen !== prevFullscreen || sidebar !== prevSidebar || docked !== prevDocked)) {
        this.flMap()?.resize();
      }
      prevFullscreen = fullscreen;
      prevSidebar = sidebar;
      prevDocked = docked;
      initialized = true;
    });

    this.destroyRef.onDestroy(() => this.unlockBodyScroll());

    this.seasonLoad$
      .pipe(
        tap(() => this.status.set('loading')),
        switchMap(year =>
          this.mapService.getMapData(year).pipe(
            catchError(() => {
              this.data.set({ circuits: [], events: [], categories: [] });
              this.selection.set(null);
              this.status.set('error');
              return EMPTY;
            })
          )
        ),
        takeUntilDestroyed()
      )
      .subscribe(res => {
        this.data.set(res);
        this.status.set('ready');
      });
  }

  readonly pins = computed<MapPinItem[]>(() => {
    const d = this.data();
    const cats = this.selectedCategoryIds();
    switch (this.mode()) {
      case 'circuits':
        return circuitPinsFromData(d, cats);
      case 'races':
        return racePinsFromData(d, cats, this.onlyUpcoming());
      default:
        return [];
    }
  });

  readonly regionPaints = computed(() =>
    buildRegionPaints(this.categories(), this.selectedCategoryIds())
  );

  readonly hasApproximatePins = computed(() =>
    this.mode() === 'races' && this.pins().some(p => p.approximate)
  );

  readonly countLabel = computed(() => {
    switch (this.mode()) {
      case 'circuits': {
        const n = this.pins().length;
        return n === 1 ? '1 circuito no mapa' : `${n} circuitos no mapa`;
      }
      case 'races': {
        const n = this.pins().length;
        return n === 1 ? '1 corrida encontrada' : `${n} corridas encontradas`;
      }
      case 'categories': {
        const n = this.regionPaints().length;
        return n === 1 ? '1 região atendida' : `${n} regiões atendidas`;
      }
    }
  });

  readonly visibleLegendCategories = computed(() => {
    const selected = this.selectedCategoryIds();
    return selected.size > 0
      ? this.categories().filter(c => selected.has(c.id))
      : this.categories();
  });

  ngOnInit(): void {
    this.loadSeason(this.season());
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.isFullscreen()) {
      this.exitFullscreen();
      return;
    }
    if (this.selection()) {
      this.closeSelection();
    }
  }

  toggleFullscreen(): void {
    const next = !this.isFullscreen();
    this.isFullscreen.set(next);
    this.sidebarOpen.set(next ? !this.isPhoneViewport() : false);
  }

  exitFullscreen(): void {
    if (this.isFullscreen()) {
      this.isFullscreen.set(false);
      this.sidebarOpen.set(false);
    }
  }

  toggleSidebar(): void {
    if (!this.isFullscreen()) return;
    const next = !this.sidebarOpen();
    this.sidebarOpen.set(next);
    if (next && this.isPhoneViewport()) {
      this.selection.set(null);
    }
  }

  setMode(next: MapMode): void {
    if (this.mode() === next) return;
    this.mode.set(next);
    this.selection.set(null);
  }

  setSeason(rawYear: string): void {
    const year = Number(rawYear);
    if (!Number.isInteger(year) || year === this.season()) return;
    this.season.set(year);
    this.selection.set(null);
    this.loadSeason(year);
  }

  toggleUpcoming(): void {
    this.onlyUpcoming.update(v => !v);
    this.selection.set(null);
  }

  toggleCategory(categoryId: string): void {
    const next = new Set(this.selectedCategoryIds());
    if (next.has(categoryId)) {
      next.delete(categoryId);
    } else {
      next.add(categoryId);
    }
    this.selectedCategoryIds.set(next);
    this.selection.set(null);
  }

  clearCategories(): void {
    this.selectedCategoryIds.set(new Set());
    this.selection.set(null);
  }

  isCategorySelected(categoryId: string): boolean {
    return this.selectedCategoryIds().has(categoryId);
  }

  onPinSelected(pin: MapPinItem): void {
    if (this.isFullscreen() && this.isPhoneViewport()) {
      this.sidebarOpen.set(false);
    }
    const byId = this.categoriesById();
    if (pin.kind === 'circuit' && pin.circuit) {
      this.selection.set({
        kind: 'circuit',
        circuit: pin.circuit,
        category: pin.categoryId ? byId.get(pin.categoryId) ?? null : null,
      });
      return;
    }
    if (pin.kind === 'race' && pin.event) {
      const circuit = pin.event.circuitId
        ? this.data().circuits.find(c => c.id === pin.event!.circuitId) ?? null
        : null;
      this.selection.set({
        kind: 'race',
        event: pin.event,
        circuit,
        category: byId.get(pin.event.categoryId) ?? null,
      });
    }
  }

  onRegionSelected(click: MapRegionClick): void {
    if (this.isFullscreen() && this.isPhoneViewport()) {
      this.sidebarOpen.set(false);
    }
    const selected = this.selectedCategoryIds();
    const pool = selected.size > 0
      ? this.categories().filter(c => selected.has(c.id))
      : this.categories();
    const matching = categoriesForRegion(pool, click.countryCode, click.stateCode);
    if (matching.length === 0) return;

    const title = click.stateCode && click.countryCode === 'BR'
      ? `${click.regionName} (${click.stateCode}, Brasil)`
      : click.regionName;

    const { kind: racesKind, races } = regionRaces(
      this.data().events,
      this.categoriesById(),
      selected,
      click.countryCode,
      click.stateCode
    );

    this.selection.set({
      kind: 'region',
      region: {
        countryCode: click.countryCode,
        stateCode: click.stateCode,
        regionName: title,
        categories: matching,
        racesKind,
        races,
      },
    });
  }

  selectCategoryFromLegend(cat: MapCategory): void {
    const active = new Set(this.selectedCategoryIds());
    if (active.size === 1 && active.has(cat.id)) {
      this.clearCategories();
      return;
    }
    this.selectedCategoryIds.set(new Set([cat.id]));
    this.selection.set(null);
  }

  closeSelection(): void {
    this.selection.set(null);
  }

  colorOf(color: string | null | undefined): string {
    return safeHexColor(color);
  }

  retryLoad(): void {
    this.loadSeason(this.season());
  }

  private loadSeason(year: number): void {
    this.seasonLoad$.next(year);
  }

  private isPhoneViewport(): boolean {
    const width = this.document.defaultView?.innerWidth;
    return typeof width === 'number' && width <= 640;
  }

  private lockBodyScroll(): void {
    if (this.prevBodyOverflow === null) {
      this.prevBodyOverflow = this.document.body.style.overflow;
    }
    this.document.body.style.overflow = 'hidden';
  }

  private unlockBodyScroll(): void {
    if (this.prevBodyOverflow === null) return;
    this.document.body.style.overflow = this.prevBodyOverflow;
    this.prevBodyOverflow = null;
  }
}
