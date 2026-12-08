import { Component } from '@angular/core';
import { Router } from '@angular/router';

import { VisualitiRefreshBus } from '../../Services/visualiti-refresh.bus';

@Component({
  selector: 'app-home-refresh',
  template: `
    <ion-button (click)="home()" aria-label="Inicio" color="primary">
      <ion-icon slot="icon-only" name="home-outline"></ion-icon>
    </ion-button>
    <ion-button (click)="refresh()" aria-label="Actualizar datos" color="primary">
      <ion-icon slot="icon-only" name="refresh-outline"></ion-icon>
    </ion-button>
  `,
  standalone: false,
})
export class HomeRefreshComponent {
  constructor(
    private readonly router: Router,
    private readonly refreshBus: VisualitiRefreshBus
  ) {}

  home(): void {
    void this.router.navigateByUrl('/map');
  }

  refresh(): void {
    this.refreshBus.request();
  }
}
