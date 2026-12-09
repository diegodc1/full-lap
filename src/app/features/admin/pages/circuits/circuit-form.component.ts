import { Component, computed, inject, input, OnInit, output } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { map, Observable, tap } from 'rxjs';
import { InputTextModule } from 'primeng/inputtext';
import { TextareaModule } from 'primeng/textarea';
import { CircuitWikidataComponent } from '../../components/circuit-wikidata/circuit-wikidata.component';
import { ImageUploadComponent } from '../../components/image-upload/image-upload.component';
import { CircuitFactsComponent } from '../../components/circuit-facts/circuit-facts.component';
import { CircuitWinnersComponent } from '../../components/circuit-winners/circuit-winners.component';
import { AdminCircuit, CircuitImageKind, CircuitRequest, PhotoCreditRequest } from '../../models/admin.model';
import { WIKIDATA_ID } from '../../models/circuit-info.model';
import { emptyToNull, httpsUrlValidator, notFutureDate, todayInBrazil, webUrlValidator } from '../../models/admin-format';
import { AdminApiService } from '../../services/admin-api.service';

const LAP_TIME = /^$|^(\d{1,2}:){0,2}\d{1,2}(\.\d{1,4})?$/;

const SAVE_FIRST = 'Salve o circuito antes de enviar imagens.';
const CREDIT_FIRST = 'Preencha autor e licença antes de enviar a foto.';
const LINK_FIRST = 'Corrija a página da foto: use um endereço https.';

/** The API refuses a photo without its author and licence. */
function photoAttributed(group: AbstractControl): ValidationErrors | null {
  const { photoUrl, photoCredit, photoLicense } = group.value;
  return !photoUrl || (photoCredit?.trim() && photoLicense?.trim()) ? null : { photoCredit: true };
}

@Component({
  selector: 'app-circuit-form',
  standalone: true,
  imports: [
    ReactiveFormsModule, InputTextModule, TextareaModule, CircuitWikidataComponent, ImageUploadComponent, CircuitFactsComponent,
    CircuitWinnersComponent,
  ],
  template: `
    <form class="form" [formGroup]="form" (ngSubmit)="submit()" novalidate>
      <label class="field full">
        <span>Nome</span>
        <input pInputText formControlName="name" placeholder="Autódromo José Carlos Pace" />
        @if (form.controls.name.invalid && form.controls.name.touched) { <small class="err">Informe o nome.</small> }
      </label>
      <label class="field">
        <span>Cidade</span>
        <input pInputText formControlName="city" placeholder="São Paulo" />
      </label>
      <label class="field">
        <span>País</span>
        <input pInputText formControlName="country" placeholder="Brasil" />
      </label>
      <label class="field">
        <span>Latitude</span>
        <input pInputText type="number" step="any" min="-90" max="90" formControlName="latitude" placeholder="-23.7036" />
        @if (form.controls.latitude.invalid) { <small class="err">Entre -90 e 90.</small> }
      </label>
      <label class="field">
        <span>Longitude</span>
        <input pInputText type="number" step="any" min="-180" max="180" formControlName="longitude" placeholder="-46.6997" />
        @if (form.controls.longitude.invalid) { <small class="err">Entre -180 e 180.</small> }
      </label>
      <label class="field">
        <span>Extensão (km)</span>
        <input pInputText type="number" step="0.001" min="0" formControlName="length" />
      </label>
      <label class="field">
        <span>Curvas</span>
        <input pInputText type="number" min="1" max="200" formControlName="qtdCurves" />
      </label>
      <label class="field">
        <span>Inauguração (ano)</span>
        <input pInputText type="number" min="1900" max="2100" formControlName="yearInauguration" />
      </label>
      <div class="field full">
        <app-circuit-wikidata [control]="form.controls.wikidataId" [circuitId]="value()?.id ?? null" [savedId]="value()?.wikidataId ?? null" />
      </div>
      <label class="field full">
        <span>Descrição</span>
        <textarea pTextarea formControlName="description" rows="3"></textarea>
      </label>
      <h3 class="section">Traçado e foto</h3>
      <div class="field full">
        <span>Traçado</span>
        <app-image-upload formControlName="layoutImageUrl" label="Traçado do circuito" [uploader]="layoutUploader" [blocked]="layoutBlocked()" [dark]="true" />
      </div>
      <label class="field">
        <span>Autor da foto</span>
        <input pInputText formControlName="photoCredit" placeholder="Jane Doe" />
      </label>
      <label class="field">
        <span>Licença da foto</span>
        <input pInputText formControlName="photoLicense" placeholder="CC BY-SA 4.0" />
      </label>
      <label class="field full">
        <span>Página da foto</span>
        <input pInputText type="url" formControlName="photoSourceUrl" placeholder="https://commons.wikimedia.org/wiki/File:..." />
        @if (form.controls.photoSourceUrl.invalid) { <small class="err">Use um endereço https.</small> }
      </label>
      <div class="field full">
        <span>Foto</span>
        <app-image-upload formControlName="photoUrl" label="Foto do circuito" [uploader]="photoUploader" [blocked]="photoBlocked()" />
        @if (form.hasError('photoCredit')) { <small class="err">A foto precisa de autor e licença.</small> }
      </div>
      <h3 class="section">Recorde da volta</h3>
      <label class="field">
        <span>Tempo</span>
        <input pInputText formControlName="lapRecordTime" placeholder="1:10.540" />
        @if (form.controls.lapRecordTime.invalid) { <small class="err">Use m:ss.mmm, como 1:10.540.</small> }
      </label>
      <label class="field">
        <span>Piloto</span>
        <input pInputText formControlName="lapRecordDriver" placeholder="Valtteri Bottas" />
      </label>
      <label class="field">
        <span>Ano</span>
        <input pInputText type="number" min="1900" max="2100" formControlName="lapRecordYear" />
      </label>
      <label class="field">
        <span>Categoria</span>
        <input pInputText formControlName="lapRecordCategory" placeholder="Fórmula 1" />
      </label>
      <h3 class="section">Fonte das informações</h3>
      <label class="field">
        <span>Nome da fonte</span>
        <input pInputText formControlName="infoSourceName" placeholder="Wikipedia" />
      </label>
      <label class="field">
        <span>Atualizado em</span>
        <input pInputText type="date" [max]="today" formControlName="infoUpdatedAt" />
        @if (form.controls.infoUpdatedAt.invalid) { <small class="err">Data não pode ser futura.</small> }
      </label>
      <label class="field full">
        <span>Link da fonte</span>
        <input pInputText type="url" formControlName="infoSourceUrl" placeholder="https://..." />
        @if (form.controls.infoSourceUrl.invalid) { <small class="err">Use um endereço http ou https.</small> }
      </label>
      <h3 class="section">Curiosidades</h3>
      <div class="field full">
        @if (value()?.id; as id) { <app-circuit-facts [circuitId]="id" /> }
        @else { <small class="hint">{{ saveFirst('curiosidades') }}</small> }
      </div>
      <h3 class="section">Últimos vencedores</h3>
      <div class="field full">
        @if (value()?.id; as id) { <app-circuit-winners [circuitId]="id" /> }
        @else { <small class="hint">{{ saveFirst('vencedores') }}</small> }
      </div>
      @if (form.invalid && form.touched) { <small class="err full">Confira os campos: extensão positiva, 1 a 200 curvas, anos entre 1900 e 2100, coordenadas, tempo, data e link.</small> }
      <div class="foot">
        <button type="button" class="cancel" (click)="cancel.emit()">Cancelar</button>
        <button type="submit" class="submit" [disabled]="saving()">
          <i [class]="saving() ? 'pi pi-spin pi-spinner' : 'pi pi-check'" aria-hidden="true"></i>Salvar
        </button>
      </div>
    </form>
  `,
  styleUrl: '../../components/admin-form.scss',
})
export class CircuitFormComponent implements OnInit {
  readonly value = input<AdminCircuit | null>(null);
  readonly saving = input(false);
  readonly save = output<CircuitRequest>();
  readonly cancel = output<void>();
  readonly imageSaved = output<AdminCircuit>();

  private readonly api = inject(AdminApiService);
  readonly today = todayInBrazil();
  readonly saveFirst = (what: string) => `Salve o circuito antes de adicionar ${what}.`;

  readonly form = inject(FormBuilder).group({
    name: ['', [Validators.required, Validators.maxLength(200)]],
    city: ['', Validators.maxLength(120)],
    country: ['', Validators.maxLength(120)],
    latitude: [null as number | null, [Validators.min(-90), Validators.max(90)]],
    longitude: [null as number | null, [Validators.min(-180), Validators.max(180)]],
    length: [null as number | null, Validators.min(0.001)],
    qtdCurves: [null as number | null, [Validators.min(1), Validators.max(200)]],
    yearInauguration: [null as number | null, [Validators.min(1900), Validators.max(2100)]],
    pathImage: [null as string | null],
    description: ['', Validators.maxLength(2000)],
    lapRecordTime: ['', [Validators.maxLength(20), Validators.pattern(LAP_TIME)]],
    lapRecordDriver: ['', Validators.maxLength(120)],
    lapRecordYear: [null as number | null, [Validators.min(1900), Validators.max(2100)]],
    lapRecordCategory: ['', Validators.maxLength(120)],
    infoSourceName: ['', Validators.maxLength(200)],
    infoSourceUrl: ['', [Validators.maxLength(500), webUrlValidator]],
    infoUpdatedAt: ['', notFutureDate],
    layoutImageUrl: [null as string | null],
    photoUrl: [null as string | null],
    photoCredit: ['', Validators.maxLength(200)],
    photoLicense: ['', Validators.maxLength(100)],
    photoSourceUrl: ['', [Validators.maxLength(500), httpsUrlValidator]],
    wikidataId: ['', [Validators.maxLength(20), Validators.pattern(WIKIDATA_ID)]],
  }, { validators: photoAttributed });

  private readonly values = toSignal(this.form.valueChanges, { initialValue: this.form.value });
  readonly layoutBlocked = computed(() => (this.value()?.id ? '' : SAVE_FIRST));
  readonly photoBlocked = computed(() => this.layoutBlocked() || this.creditProblem(this.values()));

  readonly layoutUploader = (file: File) =>
    this.uploadImage('layout', file).pipe(map(c => ({ url: c.layoutImageUrl ?? null })));
  readonly photoUploader = (file: File) =>
    this.uploadImage('photo', file, this.typedCredit(this.form.value)!).pipe(map(c => ({ url: c.photoUrl ?? null })));

  ngOnInit(): void {
    const c = this.value();
    if (c) this.form.patchValue(c);
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.save.emit({
      name: (v.name ?? '').trim(),
      city: emptyToNull(v.city),
      country: emptyToNull(v.country),
      latitude: v.latitude,
      longitude: v.longitude,
      length: v.length,
      qtdCurves: v.qtdCurves,
      yearInauguration: v.yearInauguration,
      pathImage: v.pathImage,
      layoutImageUrl: v.layoutImageUrl ?? '',
      photoUrl: v.photoUrl ?? '',
      photoCredit: emptyToNull(v.photoCredit),
      photoLicense: emptyToNull(v.photoLicense),
      photoSourceUrl: emptyToNull(v.photoSourceUrl),
      description: emptyToNull(v.description),
      lapRecordTime: emptyToNull(v.lapRecordTime),
      lapRecordDriver: emptyToNull(v.lapRecordDriver),
      lapRecordYear: v.lapRecordYear,
      lapRecordCategory: emptyToNull(v.lapRecordCategory),
      infoSourceName: emptyToNull(v.infoSourceName),
      infoSourceUrl: emptyToNull(v.infoSourceUrl),
      infoUpdatedAt: emptyToNull(v.infoUpdatedAt),
      wikidataId: v.wikidataId?.trim() ?? '',
    });
  }

  private uploadImage(kind: CircuitImageKind, file: File, credit?: PhotoCreditRequest): Observable<AdminCircuit> {
    return this.api.uploadCircuitImage(this.value()!.id, kind, file, credit).pipe(tap(c => this.imageSaved.emit(c)));
  }

  private creditProblem(v: typeof this.form.value): string {
    if (this.typedCredit(v)) return '';
    return v.photoCredit?.trim() && v.photoLicense?.trim() ? LINK_FIRST : CREDIT_FIRST;
  }

  /** The credit as typed, or null while it is not enough to send a photo. */
  private typedCredit(v: typeof this.form.value): PhotoCreditRequest | null {
    const photoCredit = v.photoCredit?.trim();
    const photoLicense = v.photoLicense?.trim();
    if (!photoCredit || !photoLicense || this.form.controls.photoSourceUrl.invalid) return null;
    return { photoCredit, photoLicense, photoSourceUrl: emptyToNull(v.photoSourceUrl) };
  }
}
