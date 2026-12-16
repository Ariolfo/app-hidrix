import { Injectable } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { firstValueFrom } from 'rxjs';

import { ApiService } from './api.service';
import { AuthService } from './auth.service';

/**
 * Deja en auditoría cuándo se abrió la app y en qué pantalla.
 * Una vez por arranque del proceso.
 */
@Injectable({ providedIn: 'root' })
export class AuditService {
  private recorded = false;

  constructor(
    private readonly api: ApiService,
    private readonly auth: AuthService
  ) {}

  async recordOpen(
    route: string,
    lat: number | null,
    lng: number | null
  ): Promise<void> {
    if (this.recorded) {
      return;
    }
    this.recorded = true;
    try {
      const token = await this.auth.getAccessToken();
      await firstValueFrom(
        this.api.post<{ id: number }>(
          '/audit/access',
          {
            route,
            lat,
            lng,
            platform: Capacitor.getPlatform(),
          },
          { token }
        )
      );
    } catch {
      this.recorded = false;
    }
  }
}
