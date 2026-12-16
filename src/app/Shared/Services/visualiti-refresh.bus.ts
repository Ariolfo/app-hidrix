import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { Subject } from 'rxjs';

/**
 * El botón de refrescar, junto al de inicio, pide el último dato de Visualiti.
 * En el mapa lo hace en el sitio. Desde otra pantalla abre el mapa y refresca.
 */
@Injectable({ providedIn: 'root' })
export class VisualitiRefreshBus {
  readonly requests = new Subject<void>();

  constructor(private readonly router: Router) {}

  request(): void {
    const path = this.router.url.split('?')[0].split('#')[0];
    if (path === '/map') {
      this.requests.next();
      return;
    }
    void this.router.navigateByUrl('/map', {
      state: { forceVisualiti: true },
    });
  }
}
