import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import type { Feature, FeatureCollection, Geometry } from 'geojson';
import type { GeoJSONSource, Map as MapLibreMap, MapLayerMouseEvent, PointLike } from 'maplibre-gl';
import { ThemeService } from '../../../core/services/theme.service';
import { MapPinItem, MapRegionPaint } from '../../../models/map.model';
import { MapService } from '../../../services/map.service';
import {
  decoratePolygonGeoJson,
  pinsToGeoJson,
  renderStripePatternData,
  spiderOffsets,
  stripePatternId,
} from '../../../utils/map-geo.utils';

export interface MapRegionClick {
  countryCode: string;
  stateCode: string | null;
  regionName: string;
}

const MAPLIBRE_CSS_ID = 'fl-maplibre-css';
const MAPLIBRE_CSS_HREF = 'assets/vendor/maplibre-gl.css';
const MAPLIBRE_WORKER_PATH = 'assets/vendor/maplibre-gl-worker.mjs';

const STYLES = {
  lightOverview: 'https://tiles.openfreemap.org/styles/positron',
  lightDetail: 'https://tiles.openfreemap.org/styles/liberty',
  dark: 'https://tiles.openfreemap.org/styles/dark',
} as const;

const PINS_SOURCE = 'fl-pins';
const WORLD_SOURCE = 'fl-world-regions';
const STATES_SOURCE = 'fl-br-states';
const SPIDER_SOURCE = 'fl-spider';
/** MapLibre's default max zoom: pins still clustered here sit on the same spot and fan out instead. */
const PIN_STACK_ZOOM = 22;
type LayerFilter = NonNullable<Parameters<MapLibreMap['setFilter']>[1]>;
const CLUSTER_FILTER: LayerFilter = ['has', 'point_count'];

/**
 * Reusable MapLibre GL map component backed by OpenFreeMap tiles and Natural Earth boundaries.
 * Loads maplibre-gl JS and CSS lazily only when rendered in the browser.
 */
@Component({
  selector: 'app-fl-map',
  standalone: true,
  host: { '(document:keydown.escape)': 'closeSpider()' },
  templateUrl: './fl-map.component.html',
  styleUrl: './fl-map.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FlMapComponent {
  private readonly document = inject(DOCUMENT);
  private readonly theme = inject(ThemeService);
  private readonly mapService = inject(MapService);
  private readonly destroyRef = inject(DestroyRef);

  readonly points = input<readonly MapPinItem[]>([]);
  readonly regions = input<readonly MapRegionPaint[]>([]);
  readonly showRegions = input(false);
  readonly cluster = input(true);
  readonly center = input<[number, number]>([-15, 18]);
  readonly zoom = input(1.5);
  readonly minHeight = input('30rem');
  readonly mapStyleKind = input<'overview' | 'detail'>('overview');
  readonly interactive = input(true);
  readonly ariaLabel = input('Mapa interativo');

  readonly pinSelected = output<MapPinItem>();
  readonly regionSelected = output<MapRegionClick>();

  readonly mapContainer = viewChild.required<ElementRef<HTMLDivElement>>('mapHost');
  readonly status = signal<'loading' | 'ready' | 'unavailable'>('loading');

  readonly styleUrl = computed(() => {
    if (this.theme.isDark()) return STYLES.dark;
    return this.mapStyleKind() === 'detail' ? STYLES.lightDetail : STYLES.lightOverview;
  });

  private map?: MapLibreMap;
  private activeStyleUrl = '';
  private styleLoaded = false;
  private worldBoundary?: FeatureCollection<Geometry>;
  private statesBoundary?: FeatureCollection<Geometry>;
  private boundariesRequested = false;
  private resizeObserver?: ResizeObserver;
  private spiderOpen = false;
  private destroyed = false;

  constructor() {
    afterNextRender(() => {
      void this.initMap();
    });

    effect(() => {
      const style = this.styleUrl();
      if (!this.map || style === this.activeStyleUrl) return;
      this.activeStyleUrl = style;
      this.styleLoaded = false;
      this.map.setStyle(style);
    });

    effect(() => {
      const pts = this.points();
      const regs = this.regions();
      const regionsOn = this.showRegions();
      if (regionsOn) {
        this.ensureBoundariesLoaded();
      }
      if (!this.map || !this.styleLoaded) return;
      this.closeSpider();
      this.syncVisibility(regionsOn);
      if (regionsOn) {
        this.syncRegions(regs);
      } else {
        this.syncPins(pts);
      }
    });

    effect(() => {
      const [lng, lat] = this.center();
      const z = this.zoom();
      if (!this.map || !this.styleLoaded || this.mapStyleKind() !== 'detail') return;
      this.map.jumpTo({ center: [lng, lat], zoom: z });
    });

    this.destroyRef.onDestroy(() => {
      this.destroyed = true;
      this.resizeObserver?.disconnect();
      this.map?.remove();
      this.map = undefined;
    });
  }

  resize(): void {
    this.map?.resize();
    if (typeof requestAnimationFrame !== 'undefined') {
      requestAnimationFrame(() => {
        if (!this.destroyed) {
          this.map?.resize();
        }
      });
    }
  }

  private ensureCssLoaded(): void {
    if (this.document.getElementById(MAPLIBRE_CSS_ID)) return;
    const link = this.document.createElement('link');
    link.id = MAPLIBRE_CSS_ID;
    link.rel = 'stylesheet';
    link.href = MAPLIBRE_CSS_HREF;
    this.document.head.appendChild(link);
  }

  private async initMap(): Promise<void> {
    this.ensureCssLoaded();
    try {
      const maplibre = await import('maplibre-gl');
      if (this.destroyed) return;
      maplibre.setWorkerUrl(new URL(MAPLIBRE_WORKER_PATH, this.document.baseURI).href);
      const container = this.mapContainer().nativeElement;
      const style = this.styleUrl();
      this.activeStyleUrl = style;

      const map = new maplibre.Map({
        container,
        style,
        center: this.center(),
        zoom: this.zoom(),
        interactive: this.interactive(),
        attributionControl: false,
      });

      map.addControl(new maplibre.AttributionControl({ compact: false }), 'bottom-right');
      if (this.interactive()) {
        map.addControl(new maplibre.NavigationControl({ showCompass: false }), 'top-right');
      }

      map.on('style.load', () => {
        if (this.destroyed) return;
        this.styleLoaded = true;
        this.setupLayers();
        this.spiderOpen = false;
        this.syncVisibility(this.showRegions());
        if (this.showRegions()) {
          this.syncRegions(this.regions());
        } else {
          this.syncPins(this.points());
        }
        this.status.set('ready');
      });

      map.on('error', () => {
        if (!this.styleLoaded && !this.destroyed) {
          this.status.set('unavailable');
        }
      });

      this.bindInteractions(map);
      if (typeof ResizeObserver !== 'undefined') {
        this.resizeObserver = new ResizeObserver(() => map.resize());
        this.resizeObserver.observe(container);
      }
      this.map = map;
      if (this.showRegions()) {
        this.ensureBoundariesLoaded();
      }
    } catch {
      if (!this.destroyed) {
        this.status.set('unavailable');
      }
    }
  }

  private ensureBoundariesLoaded(): void {
    if (this.boundariesRequested || !this.showRegions()) return;
    this.boundariesRequested = true;
    this.mapService.getBoundaryGeoJson('world')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: geo => {
          this.worldBoundary = geo;
          if (this.styleLoaded && this.showRegions()) this.syncRegions(this.regions());
        },
        error: () => {
          this.boundariesRequested = false;
        },
      });
    this.mapService.getBoundaryGeoJson('brazil-states')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: geo => {
          this.statesBoundary = geo;
          if (this.styleLoaded && this.showRegions()) this.syncRegions(this.regions());
        },
        error: () => {
          this.boundariesRequested = false;
        },
      });
  }

  private setupLayers(): void {
    const map = this.map;
    if (!map) return;

    this.addRegionLayers(map, WORLD_SOURCE, 'world', 0.45);
    this.addRegionLayers(map, STATES_SOURCE, 'states', 0.6);
    this.addPinLayers(map);
  }

  private addRegionLayers(map: MapLibreMap, sourceId: string, prefix: string, fillOpacity: number): void {
    if (!map.getSource(sourceId)) {
      map.addSource(sourceId, {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });
    }

    if (!map.getLayer(`fl-${prefix}-solid`)) {
      map.addLayer({
        id: `fl-${prefix}-solid`,
        type: 'fill',
        source: sourceId,
        filter: ['all', ['==', ['get', 'hasPaint'], 1], ['==', ['get', 'fillPattern'], '']],
        paint: {
          'fill-color': ['get', 'fillColor'],
          'fill-opacity': fillOpacity,
        },
      });
    }

    if (!map.getLayer(`fl-${prefix}-striped`)) {
      map.addLayer({
        id: `fl-${prefix}-striped`,
        type: 'fill',
        source: sourceId,
        filter: ['all', ['==', ['get', 'hasPaint'], 1], ['!=', ['get', 'fillPattern'], '']],
        paint: {
          'fill-pattern': ['get', 'fillPattern'],
          'fill-opacity': fillOpacity,
        },
      });
    }

    if (!map.getLayer(`fl-${prefix}-outline`)) {
      map.addLayer({
        id: `fl-${prefix}-outline`,
        type: 'line',
        source: sourceId,
        filter: ['==', ['get', 'hasPaint'], 1],
        paint: {
          'line-color': this.theme.isDark() ? '#E2E8F0' : '#0B1B3F',
          'line-width': prefix === 'states' ? 1 : 0.8,
          'line-opacity': 0.55,
        },
      });
    }
  }

  private addPinLayers(map: MapLibreMap): void {
    if (!map.getSource(PINS_SOURCE)) {
      map.addSource(PINS_SOURCE, {
        type: 'geojson',
        data: pinsToGeoJson([]),
        cluster: this.cluster(),
        maxzoom: PIN_STACK_ZOOM + 1,
        clusterMaxZoom: PIN_STACK_ZOOM,
        clusterRadius: 42,
      });
    }

    if (this.cluster() && !map.getLayer('fl-clusters')) {
      map.addLayer({
        id: 'fl-clusters',
        type: 'circle',
        source: PINS_SOURCE,
        filter: CLUSTER_FILTER,
        paint: {
          'circle-color': this.theme.isDark() ? '#2459D6' : '#0B1B3F',
          'circle-radius': ['step', ['get', 'point_count'], 16, 10, 21, 30, 26],
          'circle-stroke-width': 2.5,
          'circle-stroke-color': '#FFFFFF',
        },
      });

      map.addLayer({
        id: 'fl-cluster-count',
        type: 'symbol',
        source: PINS_SOURCE,
        filter: CLUSTER_FILTER,
        layout: {
          'text-field': ['get', 'point_count_abbreviated'],
          'text-font': ['Noto Sans Regular'],
          'text-size': 12,
        },
        paint: {
          'text-color': '#FFFFFF',
        },
      });
    }

    if (!map.getLayer('fl-pins-approx-halo')) {
      map.addLayer({
        id: 'fl-pins-approx-halo',
        type: 'circle',
        source: PINS_SOURCE,
        filter: ['all', ['!', ['has', 'point_count']], ['==', ['get', 'approximate'], 1]],
        paint: {
          'circle-radius': 14,
          'circle-color': ['get', 'color'],
          'circle-opacity': 0.2,
          'circle-stroke-width': 2,
          'circle-stroke-color': ['get', 'color'],
          'circle-stroke-opacity': 0.85,
        },
      });
    }

    if (!map.getLayer('fl-pins-circle')) {
      map.addLayer({
        id: 'fl-pins-circle',
        type: 'circle',
        source: PINS_SOURCE,
        filter: ['!', ['has', 'point_count']],
        paint: {
          'circle-radius': ['case', ['==', ['get', 'approximate'], 1], 6, 8],
          'circle-color': ['get', 'color'],
          'circle-opacity': ['case', ['==', ['get', 'approximate'], 1], 0.45, 0.96],
          'circle-stroke-width': 2.5,
          'circle-stroke-color': '#FFFFFF',
        },
      });
    }

    this.addSpiderLayers(map);
  }

  private addSpiderLayers(map: MapLibreMap): void {
    if (!map.getSource(SPIDER_SOURCE)) {
      map.addSource(SPIDER_SOURCE, { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    }
    const legColor = this.theme.isDark() ? '#E2E8F0' : '#0B1B3F';

    if (!map.getLayer('fl-spider-legs')) {
      map.addLayer({
        id: 'fl-spider-legs',
        type: 'line',
        source: SPIDER_SOURCE,
        filter: ['==', ['geometry-type'], 'LineString'],
        paint: { 'line-color': legColor, 'line-width': 1.2, 'line-opacity': 0.6 },
      });
    }

    if (!map.getLayer('fl-spider-pins')) {
      map.addLayer({
        id: 'fl-spider-pins',
        type: 'circle',
        source: SPIDER_SOURCE,
        filter: ['==', ['geometry-type'], 'Point'],
        paint: {
          'circle-radius': ['case', ['has', 'pinId'], 8, 3.5],
          'circle-color': ['coalesce', ['get', 'color'], legColor],
          'circle-opacity': 0.96,
          'circle-stroke-width': ['case', ['has', 'pinId'], 2.5, 0],
          'circle-stroke-color': '#FFFFFF',
        },
      });
    }
  }

  private syncVisibility(regionsOn: boolean): void {
    const map = this.map;
    if (!map) return;
    const pinVis = regionsOn ? 'none' : 'visible';
    const regVis = regionsOn ? 'visible' : 'none';

    for (const id of ['fl-clusters', 'fl-cluster-count', 'fl-pins-approx-halo', 'fl-pins-circle']) {
      if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', pinVis);
    }
    for (const id of [
      'fl-world-solid', 'fl-world-striped', 'fl-world-outline',
      'fl-states-solid', 'fl-states-striped', 'fl-states-outline',
    ]) {
      if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', regVis);
    }
  }

  private syncPins(pins: readonly MapPinItem[]): void {
    const source = this.map?.getSource(PINS_SOURCE) as GeoJSONSource | undefined;
    source?.setData(pinsToGeoJson(pins));
  }

  private syncRegions(paints: readonly MapRegionPaint[]): void {
    const map = this.map;
    if (!map) return;

    for (const paint of paints) {
      if (paint.colors.length < 2) continue;
      const id = stripePatternId(paint.colors);
      if (map.hasImage(id)) continue;
      const imgData = renderStripePatternData(paint.colors);
      if (imgData) {
        map.addImage(id, imgData, { pixelRatio: 1 });
      }
    }

    if (this.worldBoundary) {
      const worldSource = map.getSource(WORLD_SOURCE) as GeoJSONSource | undefined;
      worldSource?.setData(decoratePolygonGeoJson(this.worldBoundary, paints, 'world'));
    }
    if (this.statesBoundary) {
      const statesSource = map.getSource(STATES_SOURCE) as GeoJSONSource | undefined;
      statesSource?.setData(decoratePolygonGeoJson(this.statesBoundary, paints, 'brazil-states'));
    }
  }

  private bindInteractions(map: MapLibreMap): void {
    map.on('click', 'fl-clusters', e => {
      if (!this.spiderPinAt(e.point)) void this.handleClusterClick(e);
    });
    map.on('click', 'fl-pins-circle', e => {
      if (!this.spiderPinAt(e.point)) this.handlePinClick(e);
    });
    map.on('click', 'fl-spider-pins', e => this.handlePinClick(e));
    map.on('click', e => {
      if (!this.pinOrClusterAt(e.point)) this.closeSpider();
    });
    map.on('zoomstart', () => this.closeSpider());
    map.on('click', 'fl-states-solid', e => this.handleRegionClick(e));
    map.on('click', 'fl-states-striped', e => this.handleRegionClick(e));
    map.on('click', 'fl-world-solid', e => {
      // Skip world layer click if a Brazilian state feature sits right underneath the pointer.
      const stateHit = map.queryRenderedFeatures(e.point, { layers: ['fl-states-solid', 'fl-states-striped'] });
      if (stateHit.length > 0) return;
      this.handleRegionClick(e);
    });
    map.on('click', 'fl-world-striped', e => {
      const stateHit = map.queryRenderedFeatures(e.point, { layers: ['fl-states-solid', 'fl-states-striped'] });
      if (stateHit.length > 0) return;
      this.handleRegionClick(e);
    });

    const interactiveLayers = [
      'fl-clusters', 'fl-pins-circle', 'fl-spider-pins',
      'fl-states-solid', 'fl-states-striped',
      'fl-world-solid', 'fl-world-striped',
    ];
    for (const layer of interactiveLayers) {
      map.on('mouseenter', layer, () => {
        if (this.interactive()) map.getCanvas().style.cursor = 'pointer';
      });
      map.on('mouseleave', layer, () => {
        if (this.interactive()) map.getCanvas().style.cursor = '';
      });
    }
  }

  private async handleClusterClick(e: MapLayerMouseEvent): Promise<void> {
    const map = this.map;
    const feature = e.features?.[0];
    if (!map || !feature || feature.geometry.type !== 'Point') return;
    const clusterId = feature.properties?.['cluster_id'];
    if (clusterId == null) return;
    const source = map.getSource(PINS_SOURCE) as GeoJSONSource | undefined;
    if (!source) return;
    try {
      const nextZoom = await source.getClusterExpansionZoom(Number(clusterId));
      if (nextZoom > PIN_STACK_ZOOM) {
        const leaves = await source.getClusterLeaves(Number(clusterId), Infinity, 0);
        const ids = new Set(leaves.map(leaf => leaf.properties?.['pinId']));
        const pins = this.points().filter(p => ids.has(p.id));
        this.openSpider(feature.geometry.coordinates as [number, number], pins, Number(clusterId));
        return;
      }
      map.easeTo({
        center: feature.geometry.coordinates as [number, number],
        zoom: nextZoom,
      });
    } catch {}
  }

  closeSpider(): void {
    if (!this.spiderOpen || !this.map) return;
    this.spiderOpen = false;
    this.setSpiderData([]);
    this.setClusterFilter(CLUSTER_FILTER);
  }

  private openSpider(center: [number, number], pins: readonly MapPinItem[], clusterId: number): void {
    const map = this.map;
    if (!map) return;
    const origin = map.project(center);
    const features = spiderOffsets(pins.length).flatMap(([dx, dy], i): Feature[] => {
      const spot = map.unproject([origin.x + dx, origin.y + dy]).toArray();
      return [
        { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [center, spot] } },
        { type: 'Feature', properties: { pinId: pins[i].id, color: pins[i].color }, geometry: { type: 'Point', coordinates: spot } },
      ];
    });
    features.push({ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: center } });
    this.setSpiderData(features);
    this.setClusterFilter(['all', ['has', 'point_count'], ['!=', ['get', 'cluster_id'], clusterId]]);
    this.spiderOpen = true;
  }

  private setSpiderData(features: Feature[]): void {
    const source = this.map?.getSource(SPIDER_SOURCE) as GeoJSONSource | undefined;
    source?.setData({ type: 'FeatureCollection', features });
  }

  private setClusterFilter(filter: LayerFilter): void {
    for (const id of ['fl-clusters', 'fl-cluster-count']) {
      if (this.map?.getLayer(id)) this.map.setFilter(id, filter);
    }
  }

  private spiderPinAt(point: PointLike): boolean {
    return this.spiderOpen && this.featuresAt(point, ['fl-spider-pins']);
  }

  private pinOrClusterAt(point: PointLike): boolean {
    return this.featuresAt(point, ['fl-spider-pins', 'fl-clusters', 'fl-pins-circle']);
  }

  private featuresAt(point: PointLike, layers: string[]): boolean {
    const map = this.map;
    if (!map) return false;
    const present = layers.filter(id => map.getLayer(id));
    return present.length > 0 && map.queryRenderedFeatures(point, { layers: present }).length > 0;
  }

  private handlePinClick(e: MapLayerMouseEvent): void {
    const feature = e.features?.[0];
    const pinId = feature?.properties?.['pinId'];
    if (!pinId) return;
    const pin = this.points().find(p => p.id === pinId);
    if (pin) {
      this.pinSelected.emit(pin);
    }
  }

  private handleRegionClick(e: MapLayerMouseEvent): void {
    const feature = e.features?.[0];
    const props = feature?.properties as Record<string, unknown> | undefined;
    if (!props) return;
    const countryCode = String(props['countryCode'] ?? '').trim();
    const rawState = props['stateCode'] != null ? String(props['stateCode']).trim() : '';
    const regionName = String(props['name'] ?? countryCode);
    if (!countryCode) return;
    this.regionSelected.emit({
      countryCode,
      stateCode: rawState || null,
      regionName,
    });
  }
}
