import { Component, inject, OnInit, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { MessageService } from 'primeng/api';
import { SelectModule } from 'primeng/select';
import { SkeletonModule } from 'primeng/skeleton';
import { NewsCardComponent } from '../../../components/news-card/news-card.component';
import { EmptyStateComponent } from '../../components/empty-state/empty-state.component';
import { PageHeaderComponent } from '../../components/page-header/page-header.component';
import { AdminNews } from '../../models/admin.model';
import { CATEGORY_KEYS, labelOf } from '../../models/admin-options';
import { apiErrorMessage } from '../../models/admin-format';
import { AdminApiService } from '../../services/admin-api.service';

/** News come from RSS feeds and live in a cache: here they are checked and the cache is renewed. */
@Component({
  selector: 'app-news-page',
  standalone: true,
  imports: [FormsModule, SelectModule, SkeletonModule, NewsCardComponent, EmptyStateComponent, PageHeaderComponent],
  templateUrl: './news-page.component.html',
  styleUrl: './news-page.component.scss',
})
export class NewsPageComponent implements OnInit {
  private readonly api = inject(AdminApiService);
  private readonly messages = inject(MessageService);

  readonly categories = CATEGORY_KEYS;
  readonly news = signal<AdminNews[]>([]);
  readonly category = signal<string | null>(null);
  readonly loading = signal(true);
  readonly refreshing = signal(false);

  ngOnInit(): void {
    this.load();
  }

  pickCategory(category: string | null): void {
    this.category.set(category);
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.api.news(this.category())
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({ next: list => this.news.set(list), error: err => this.fail(err) });
  }

  refresh(): void {
    this.refreshing.set(true);
    this.api.refreshNews()
      .pipe(finalize(() => this.refreshing.set(false)))
      .subscribe({
        next: res => {
          this.messages.add({ severity: 'success', summary: 'Notícias atualizadas', detail: `${res.totalCount} notícias nos feeds.`, life: 4000 });
          this.load();
        },
        error: err => this.fail(err),
      });
  }

  categoryLabel(key: string | null): string {
    return labelOf(CATEGORY_KEYS, key);
  }

  private fail(err: HttpErrorResponse): void {
    if (err.status !== 401) this.messages.add({ severity: 'error', summary: 'Não deu certo', detail: apiErrorMessage(err), life: 8000 });
  }
}
