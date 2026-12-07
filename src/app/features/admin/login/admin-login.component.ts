import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import { AuthService } from '../../../core/auth/auth.service';
import { LoginChallenge } from '../../../core/auth/auth.model';
import { AuthCardComponent } from './auth-card.component';
import { authError } from './auth-errors';

/** Step 1: the password. It never opens the admin by itself; it leads to the 2FA step. */
@Component({
  selector: 'app-admin-login',
  standalone: true,
  imports: [FormsModule, InputTextModule, MessageModule, AuthCardComponent],
  templateUrl: './admin-login.component.html',
})
export class AdminLoginComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  username = '';
  password = '';
  readonly loading = signal(false);
  readonly error = signal('');

  submit(): void {
    if (!this.username || !this.password || this.loading()) return;
    this.loading.set(true);
    this.error.set('');
    this.auth.login(this.username, this.password).subscribe({
      next: res => this.next(res),
      error: (err: HttpErrorResponse) => this.fail(err),
    });
  }

  private next(res: LoginChallenge): void {
    this.password = '';
    this.router.navigate(['/admin/login', res.totpConfigured ? 'codigo' : 'configurar']);
  }

  private fail(err: HttpErrorResponse): void {
    this.password = '';
    this.loading.set(false);
    this.error.set(authError(err, 'Usuário ou senha inválidos.'));
  }
}
