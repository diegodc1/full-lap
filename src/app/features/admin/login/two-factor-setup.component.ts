import { Component, inject, OnInit, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import { AuthService } from '../../../core/auth/auth.service';
import { TwoFactorSetup } from '../../../core/auth/auth.model';
import { AuthCardComponent } from './auth-card.component';
import { authError, SIX_DIGITS } from './auth-errors';

/**
 * First access: the API shows the QR code once; the first code from the app turns 2FA on and
 * brings the recovery codes, also shown only once.
 */
@Component({
  selector: 'app-two-factor-setup',
  standalone: true,
  imports: [FormsModule, InputTextModule, MessageModule, AuthCardComponent],
  templateUrl: './two-factor-setup.component.html',
  styleUrl: './two-factor-setup.component.scss',
})
export class TwoFactorSetupComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  code = '';
  readonly setup = signal<TwoFactorSetup | null>(null);
  readonly alreadyShown = signal(false);
  readonly recoveryCodes = signal<string[]>([]);
  readonly saved = signal(false);
  readonly copied = signal(false);
  readonly loading = signal(false);
  readonly error = signal('');

  ngOnInit(): void {
    this.auth.setupTwoFactor().subscribe({
      next: res => this.setup.set(res.qrCodeDataUrl.startsWith('data:image/png;base64,') ? res : null),
      error: (err: HttpErrorResponse) => this.setupFailed(err),
    });
  }

  ready(): boolean {
    return SIX_DIGITS.test(this.code.trim());
  }

  confirm(): void {
    if (!this.ready() || this.loading()) return;
    this.loading.set(true);
    this.error.set('');
    this.auth.confirmTwoFactor(this.code.trim()).subscribe({
      next: codes => this.recoveryCodes.set(codes),
      error: (err: HttpErrorResponse) => this.fail(err),
    });
  }

  copyCodes(): void {
    navigator.clipboard?.writeText(this.recoveryCodes().join('\n')).then(() => this.copied.set(true), () => undefined);
  }

  finish(): void {
    this.recoveryCodes.set([]);
    this.router.navigate(['/admin']);
  }

  private setupFailed(err: HttpErrorResponse): void {
    if (err.status === 409) {
      this.alreadyShown.set(true);
      return;
    }
    if (!this.auth.hasChallenge()) {
      this.router.navigate(['/admin/login']);
      return;
    }
    this.error.set(authError(err, 'O tempo para esta etapa acabou. Entre de novo.'));
  }

  private fail(err: HttpErrorResponse): void {
    this.loading.set(false);
    this.code = '';
    if (!this.auth.hasChallenge()) {
      this.router.navigate(['/admin/login']);
      return;
    }
    this.error.set(authError(err, 'Código inválido. Confira o relógio do celular e tente de novo.'));
  }
}
