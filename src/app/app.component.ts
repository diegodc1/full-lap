import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { HeaderComponent } from "./layout/header/header.component";
import { SubHeaderComponent } from "./layout/sub-header/sub-header.component";
import { AnalyticsService } from "./core/services/analytics.service";

import { OnInit } from '@angular/core';
import { PrimeNG } from 'primeng/config';
import { FooterComponent } from "./layout/footer/footer.component";

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [HeaderComponent, SubHeaderComponent, RouterOutlet, FooterComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent {
  title = 'full_lap';
  
  constructor(private primeng: PrimeNG, private analytics: AnalyticsService) {}

  ngOnInit() {
    this.primeng.ripple.set(true);
    this.analytics.start();
  }
}
