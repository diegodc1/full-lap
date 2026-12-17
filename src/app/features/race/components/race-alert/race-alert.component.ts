import { Component, ElementRef, Injector, afterNextRender, inject, input, signal, viewChild } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { animate, style, transition, trigger } from '@angular/animations';
import { MessageService } from 'primeng/api';
import { RaceAlertService } from '../../../../services/race-alert.service';

let nextId = 0;

@Component({
  selector: 'app-race-alert',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './race-alert.component.html',
  styleUrl: './race-alert.component.scss',
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'onEscape()',
  },
  animations: [
    trigger('popover', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(-0.5rem)' }),
        animate('150ms ease-out', style({ opacity: 1, transform: 'none' })),
      ]),
      transition(':leave', [animate('100ms ease-in', style({ opacity: 0 }))]),
    ]),
  ],
})
export class RaceAlertComponent {
  readonly eventId = input.required<string>();

  readonly alertTimes = [
    { value: '180', label: '3 horas antes' },
    { value: '120', label: '2 horas antes' },
    { value: '60', label: '1 hora antes' },
    { value: '30', label: '30 minutos antes' },
    { value: '15', label: '15 minutos antes' },
    { value: '5', label: '5 minutos antes' },
  ];
  readonly alertTypes = [
    { value: 'false', label: 'Individual (Somente para esta corrida)' },
    { value: 'true', label: 'Categoria (Para todas as corridas desta categoria)' },
  ];
  readonly popoverId = `race-alert-${nextId++}`;
  readonly open = signal(false);

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private readonly alertService = inject(RaceAlertService);
  private readonly messages = inject(MessageService);
  private readonly toggleButton = viewChild.required<ElementRef<HTMLButtonElement>>('toggleButton');
  private readonly emailInput = viewChild<ElementRef<HTMLInputElement>>('emailInput');

  readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', Validators.required],
    time: ['', Validators.required],
    allRaces: ['', Validators.required],
  });

  toggle(): void {
    if (this.open()) {
      this.close();
      return;
    }
    this.open.set(true);
    afterNextRender(() => this.emailInput()?.nativeElement.focus(), { injector: this.injector });
  }

  close(): void {
    this.open.set(false);
  }

  cancel(): void {
    this.close();
    this.form.reset();
  }

  choose(field: 'time' | 'allRaces', value: string): void {
    this.form.patchValue({ [field]: value });
  }

  onDocumentClick(event: Event): void {
    if (this.open() && !this.host.nativeElement.contains(event.target as Node)) {
      this.close();
    }
  }

  onEscape(): void {
    if (!this.open()) return;
    this.close();
    this.toggleButton().nativeElement.focus();
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.alertService.createAlert({ eventId: this.eventId(), ...this.form.getRawValue() }).subscribe({
      next: () => {
        this.notify('success', 'Alerta criado com sucesso!', 'Você receberá um e-mail antes da corrida.');
        this.cancel();
      },
      error: (error: HttpErrorResponse) => this.notifyFailure(error),
    });
  }

  private notifyFailure(error: HttpErrorResponse): void {
    if (error.status === 409) {
      this.notify('warn', 'Não foi possível criar o alerta', error.error || 'Alerta já existente');
      return;
    }
    this.notify('error', 'Erro ao criar alerta', 'Por favor, tente novamente mais tarde.');
  }

  private notify(severity: 'success' | 'warn' | 'error', summary: string, detail: string): void {
    this.messages.add({ severity, summary, detail });
  }
}
