import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import { AuthService } from '../../../core/auth/auth.service';
import { SecondFactor } from '../../../core/auth/auth.model';
import { AuthCardComponent } from './auth-card.component';
import { authError, RECOVERY_CODE, SIX_DIGITS } from './auth-errors';

/** Step 2: the 6-digit code from the authenticator app, or a recovery code when the phone is not at hand. */
@Component({
  selector: 'app-two-factor',
  standalone: true,
  imports: [FormsModule, InputTextModule, MessageModule, AuthCardComponent],
  template: `
    <app-auth-card step="Passo 2 de 2" [title]="useRecovery() ? 'Código de recuperação' : 'Código do autenticador'"
      [hint]="useRecovery() ? 'Digite um dos códigos que você guardou ao ativar o 2FA. Cada um vale uma vez.' : 'Abra o app autenticador e digite os 6 dígitos do Full Lap.'">
      <form (ngSubmit)="submit()">
        @if (useRecovery()) {
          <label class="field" for="recovery-code">
            <span>Código de recuperação</span>
            <input pInputText id="recovery-code" name="recovery" class="code" autocomplete="off" placeholder="XXXX-XXXX-XXXX"
              maxlength="14" [(ngModel)]="recoveryCode" />
          </label>
        } @else {
          <label class="field" for="totp-code">
            <span>Código de 6 dígitos</span>
            <input pInputText id="totp-code" name="code" class="code" inputmode="numeric" autocomplete="one-time-code"
              maxlength="6" placeholder="000000" [(ngModel)]="code" />
          </label>
        }

        @if (error()) {
          <p-message severity="error" [text]="error()" />
        }

        <button type="submit" class="submit" [disabled]="!ready() || loading()">
          <i [class]="loading() ? 'pi pi-spin pi-spinner' : 'pi pi-sign-in'" aria-hidden="true"></i>Entrar
        </button>
        <button type="button" class="link-btn" (click)="switchMode()">
          {{ useRecovery() ? 'Usar o código do app' : 'Não estou com o celular: usar código de recuperação' }}
        </button>
      </form>
    </app-auth-card>
  `,
})
export class TwoFactorComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  code = '';
  recoveryCode = '';
  readonly useRecovery = signal(false);
  readonly loading = signal(false);
  readonly error = signal('');

  ready(): boolean {
    return this.useRecovery() ? RECOVERY_CODE.test(this.recoveryCode.trim()) : SIX_DIGITS.test(this.code.trim());
  }

  switchMode(): void {
    this.useRecovery.update(v => !v);
    this.error.set('');
  }

  submit(): void {
    if (!this.ready() || this.loading()) return;
    this.loading.set(true);
    this.error.set('');
    this.auth.verifyTwoFactor(this.factor()).subscribe({
      next: () => this.router.navigate(['/admin']),
      error: (err: HttpErrorResponse) => this.fail(err),
    });
  }

  private factor(): SecondFactor {
    return this.useRecovery() ? { recoveryCode: this.recoveryCode.trim().toUpperCase() } : { code: this.code.trim() };
  }

  private fail(err: HttpErrorResponse): void {
    this.loading.set(false);
    this.code = '';
    if (!this.auth.hasChallenge()) {
      this.router.navigate(['/admin/login']);
      return;
    }
    this.error.set(authError(err, 'Código inválido. Confira e tente de novo.'));
  }
}
