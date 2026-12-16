import { Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import {
  Project,
  ProjectOption,
  ProjectStationsOverview,
  UpsertProjectPayload,
} from '../Models/assignment';
import { ApiService } from './api.service';
import { AuthService } from './auth.service';

/** Proyectos y asignación de estaciones Visualiti. */
@Injectable({ providedIn: 'root' })
export class ProjectService {
  constructor(
    private readonly api: ApiService,
    private readonly auth: AuthService
  ) {}

  async listOpen(countryId?: number | null): Promise<ProjectOption[]> {
    return firstValueFrom(
      this.api.get<ProjectOption[]>('/projects/options', {
        params: countryId ? { countryId } : undefined,
      })
    );
  }

  async list(includeInactive = false, includeDeleted = false): Promise<Project[]> {
    const token = await this.auth.getAccessToken();
    return firstValueFrom(
      this.api.get<Project[]>('/projects', {
        token,
        params: { includeInactive, includeDeleted },
      })
    );
  }

  async restore(id: number): Promise<Project> {
    const token = await this.auth.getAccessToken();
    return firstValueFrom(
      this.api.post<Project>(`/projects/${id}/restore`, {}, token)
    );
  }

  async setActive(id: number, active: boolean): Promise<Project> {
    const token = await this.auth.getAccessToken();
    return firstValueFrom(
      this.api.patch<Project>(`/projects/${id}/active`, { active }, token)
    );
  }

  async overview(): Promise<ProjectStationsOverview> {
    const token = await this.auth.getAccessToken();
    return firstValueFrom(
      this.api.get<ProjectStationsOverview>('/projects/stations-overview', {
        token,
      })
    );
  }

  async create(payload: UpsertProjectPayload): Promise<Project> {
    const token = await this.auth.getAccessToken();
    return firstValueFrom(this.api.post<Project>('/projects', payload, token));
  }

  async update(id: number, payload: UpsertProjectPayload): Promise<Project> {
    const token = await this.auth.getAccessToken();
    return firstValueFrom(
      this.api.put<Project>(`/projects/${id}`, payload, token)
    );
  }

  async remove(id: number): Promise<void> {
    const token = await this.auth.getAccessToken();
    await firstValueFrom(
      this.api.delete<{ ok: boolean }>(`/projects/${id}`, token)
    );
  }

  async setStations(projectId: number, serials: string[]): Promise<Project> {
    const token = await this.auth.getAccessToken();
    return firstValueFrom(
      this.api.put<Project>(
        `/projects/${projectId}/stations`,
        { serials },
        token
      )
    );
  }

  async assignStation(projectId: number, serial: string): Promise<void> {
    const token = await this.auth.getAccessToken();
    await firstValueFrom(
      this.api.post<{ ok: boolean }>(
        `/projects/${projectId}/stations/${encodeURIComponent(serial)}`,
        {},
        token
      )
    );
  }

  async unassignStation(projectId: number, serial: string): Promise<void> {
    const token = await this.auth.getAccessToken();
    await firstValueFrom(
      this.api.delete<{ ok: boolean }>(
        `/projects/${projectId}/stations/${encodeURIComponent(serial)}`,
        token
      )
    );
  }
}
