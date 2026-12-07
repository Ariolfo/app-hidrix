import { Injectable } from '@angular/core';
import { CanActivate, Router, UrlTree } from '@angular/router';

import { FarmerStationService } from '../Services/farmer-station.service';

/** Permite la vista de asignación al administrador o al líder de un proyecto. */
@Injectable({ providedIn: 'root' })
export class LeaderOrAdminGuard implements CanActivate {
  constructor(
    private readonly farmerStations: FarmerStationService,
    private readonly router: Router
  ) {}

  async canActivate(): Promise<boolean | UrlTree> {
    try {
      const allowed = await this.farmerStations.canView();
      return allowed ? true : this.router.createUrlTree(['/map']);
    } catch {
      return this.router.createUrlTree(['/map']);
    }
  }
}
