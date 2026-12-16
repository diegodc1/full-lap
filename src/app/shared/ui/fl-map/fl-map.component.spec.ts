import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import type { FeatureCollection, LineString, Point } from 'geojson';
import type { Map as MapLibreMap, MapLayerMouseEvent } from 'maplibre-gl';
import { MapPinItem } from '../../../models/map.model';
import { FlMapComponent } from './fl-map.component';

describe('FlMapComponent', () => {
  let component: FlMapComponent;
  let fixture: ComponentFixture<FlMapComponent>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FlMapComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(FlMapComponent);
    component = fixture.componentInstance;
    spyOn<any>(component, 'initMap').and.resolveTo();
    httpMock = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should create and expose the map region with accessible label', () => {
    expect(component).toBeTruthy();
    const region = fixture.nativeElement.querySelector('[role="region"]');
    expect(region?.getAttribute('aria-label')).toBe('Mapa interativo');
  });

  it('switches the OpenFreeMap style URL cleanly when theme or detail kind changes', () => {
    expect(component.styleUrl()).toContain('positron');
    fixture.componentRef.setInput('mapStyleKind', 'detail');
    fixture.detectChanges();
    expect(component.styleUrl()).toContain('liberty');
  });

  it('defers Natural Earth boundary GeoJSON downloads until showRegions becomes true', () => {
    expect(component.showRegions()).toBeFalse();
    httpMock.expectNone('assets/map/world-countries.geojson');
    httpMock.expectNone('assets/map/brazil-states.geojson');

    fixture.componentRef.setInput('showRegions', true);
    fixture.detectChanges();

    const worldReq = httpMock.expectOne('assets/map/world-countries.geojson');
    const brReq = httpMock.expectOne('assets/map/brazil-states.geojson');
    expect(worldReq.request.method).toBe('GET');
    expect(brReq.request.method).toBe('GET');
    worldReq.flush({ type: 'FeatureCollection', features: [] });
    brReq.flush({ type: 'FeatureCollection', features: [] });

    // Re-triggering showRegions does not refetch cached GeoJSONs.
    fixture.componentRef.setInput('showRegions', false);
    fixture.detectChanges();
    fixture.componentRef.setInput('showRegions', true);
    fixture.detectChanges();
    httpMock.expectNone('assets/map/world-countries.geojson');
    httpMock.expectNone('assets/map/brazil-states.geojson');
  });

  describe('cluster click', () => {
    const pin = (id: string, color = '#E10600'): MapPinItem => ({
      id, kind: 'race', title: id, latitude: 25.49, longitude: 51.45, color, approximate: false,
    });
    const clusterClick = {
      features: [{ geometry: { type: 'Point', coordinates: [51.45, 25.49] }, properties: { cluster_id: 7 } }],
    } as unknown as MapLayerMouseEvent;

    type SpiderData = FeatureCollection<Point | LineString>;

    function fakeMap(expansionZoom: number, leafIds = ['race:f1', 'race:f2']) {
      const spiderSource = { setData: jasmine.createSpy('setData') };
      const pinsSource = {
        getClusterExpansionZoom: jasmine.createSpy().and.resolveTo(expansionZoom),
        getClusterLeaves: jasmine.createSpy().and.resolveTo(leafIds.map(pinId => ({ properties: { pinId } }))),
      };
      const map = {
        getSource: (id: string) => (id === 'fl-spider' ? spiderSource : pinsSource),
        getLayer: () => ({}),
        setFilter: jasmine.createSpy('setFilter'),
        project: ([x, y]: [number, number]) => ({ x: x * 10, y: y * 10 }),
        unproject: ([x, y]: [number, number]) => ({ toArray: () => [x / 10, y / 10] }),
        queryRenderedFeatures: jasmine.createSpy('queryRenderedFeatures').and.returnValue([]),
        easeTo: jasmine.createSpy('easeTo'),
        remove: () => undefined,
      };
      component['map'] = map as unknown as MapLibreMap;
      fixture.componentRef.setInput('points', [
        pin('race:f1'), pin('race:f2', '#0057B8'), pin('race:moto'),
        ...leafIds.filter(id => id.startsWith('race:x')).map(id => pin(id)),
      ]);
      const spider = (): SpiderData => spiderSource.setData.calls.mostRecent().args[0];
      return { map, spider };
    }

    const spiderPins = (data: SpiderData) =>
      data.features.filter(f => f.geometry.type === 'Point' && f.properties?.['pinId']);

    it('fans the pins that still share one spot at max zoom out around it, one pin per race', async () => {
      const { map, spider } = fakeMap(23);

      await component['handleClusterClick'](clusterClick);

      const pins = spiderPins(spider());
      expect(pins.map(f => f.properties?.['pinId'])).toEqual(['race:f1', 'race:f2']);
      expect(pins.map(f => f.properties?.['color'])).toEqual(['#E10600', '#0057B8']);
      const legs = spider().features.filter(f => f.geometry.type === 'LineString');
      expect(legs.length).toBe(2);
      legs.forEach(leg => expect((leg.geometry as LineString).coordinates[0]).toEqual([51.45, 25.49]));
      expect(map.setFilter).toHaveBeenCalledWith('fl-clusters', ['all', ['has', 'point_count'], ['!=', ['get', 'cluster_id'], 7]]);
      expect(map.easeTo).not.toHaveBeenCalled();
    });

    it('spreads a big stack like Interlagos into as many separate pins', async () => {
      const ids = Array.from({ length: 9 }, (_, i) => `race:x${i}`);
      const { spider } = fakeMap(23, ids);

      await component['handleClusterClick'](clusterClick);

      const spots = spiderPins(spider()).map(f => JSON.stringify((f.geometry as Point).coordinates));
      expect(spots.length).toBe(9);
      expect(new Set(spots).size).toBe(9);
    });

    it('opens the race of a fanned-out pin', async () => {
      fakeMap(23);
      await component['handleClusterClick'](clusterClick);
      const selected: MapPinItem[] = [];
      component.pinSelected.subscribe(p => selected.push(p));

      component['handlePinClick']({ features: [{ properties: { pinId: 'race:f2' } }] } as unknown as MapLayerMouseEvent);

      expect(selected.map(p => p.id)).toEqual(['race:f2']);
    });

    it('folds the fan back and shows the cluster again on Escape', async () => {
      const { map, spider } = fakeMap(23);
      await component['handleClusterClick'](clusterClick);

      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));

      expect(spider().features).toEqual([]);
      expect(map.setFilter).toHaveBeenCalledWith('fl-clusters', ['has', 'point_count']);
    });

    it('zooms into a cluster whose pins split before max zoom', async () => {
      const { map } = fakeMap(10);

      await component['handleClusterClick'](clusterClick);

      expect(map.easeTo).toHaveBeenCalledWith({ center: [51.45, 25.49], zoom: 10 });
      expect(map.setFilter).not.toHaveBeenCalled();
    });

    it('opens a lone pin directly', () => {
      fakeMap(23);
      const selected: MapPinItem[] = [];
      component.pinSelected.subscribe(p => selected.push(p));

      component['handlePinClick']({ features: [{ properties: { pinId: 'race:moto' } }] } as unknown as MapLayerMouseEvent);

      expect(selected.map(p => p.id)).toEqual(['race:moto']);
    });
  });
});
