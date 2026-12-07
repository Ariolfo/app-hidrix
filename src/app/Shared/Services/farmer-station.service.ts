import { Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import {
  AssignFarmerStationPayload,
  FarmerAssignOptions,
  FarmerStation,
  FarmerStationList,
} from '../Models/assignment';
import { ApiService } from './api.service';
import { AuthService } from './auth.service';

/** Asignación de estaciones a agricultores. */
@Injectable({ providedIn: 'root' })
export class FarmerStationService {
  constructor(
    private readonly api: ApiService,
    private readonly auth: AuthService
  ) {}

  async canView(): Promise<boolean> {
    const token = await this.auth.getAccessToken();
    return firstValueFrom(
      this.api.get<boolean>('/me/farmer-assignment-access', { token })
    );
  }

  async options(): Promise<FarmerAssignOptions> {
    const token = await this.auth.getAccessToken();
    return firstValueFrom(
      this.api.get<FarmerAssignOptions>('/farmer-stations/options', { token })
    );
  }

  async list(): Promise<FarmerStationList> {
    const token = await this.auth.getAccessToken();
    return firstValueFrom(
      this.api.get<FarmerStationList>('/farmer-stations', { token })
    );
  }

  async assign(payload: AssignFarmerStationPayload): Promise<FarmerStation> {
    const token = await this.auth.getAccessToken();
    return firstValueFrom(
      this.api.post<FarmerStation>('/farmer-stations', payload, token)
    );
  }

  async unassign(assignmentId: number): Promise<void> {
    const token = await this.auth.getAccessToken();
    await firstValueFrom(
      this.api.delete<{ ok: boolean }>(
        `/farmer-stations/${assignmentId}`,
        token
      )
    );
  }

  /** Seriales que el usuario actual puede consultar (vacío = admin / sin filtro). */
  async myAssignedSerials(): Promise<string[]> {
    const token = await this.auth.getAccessToken();
    return firstValueFrom(
      this.api.get<string[]>('/me/assigned-serials', { token })
    );
  }
}
