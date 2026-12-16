import { Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { ApiService } from './api.service';
import { AuthService } from './auth.service';

/** Usuario con rol Admin. */
export interface AdminUser {
  id: string;
  name: string;
  email: string;
  active: boolean;
  registeredAt: string;
  country?: string | null;
  department?: string | null;
  city?: string | null;
  countryId?: number | null;
  departmentId?: number | null;
  cityId?: number | null;
  projectId?: number | null;
  projectName?: string | null;
  isProjectLeader?: boolean;
  isSuperUser?: boolean;
}

export interface FarmerDirectory {
  countries: FarmerCountryGroup[];
  stats: FarmerStats;
}

export interface FarmerCountryGroup {
  countryName: string;
  projects: FarmerProjectGroup[];
}

export interface FarmerProjectGroup {
  projectName: string;
  farmers: FarmerRow[];
}

export interface FarmerRow {
  id: string;
  name: string;
  email: string;
  active: boolean;
  countryName: string;
  projectName: string;
}

export interface FarmerStats {
  total: number;
  active: number;
  withProject: number;
  withoutProject: number;
  byCountry: FarmerStatTile[];
  byProject: FarmerStatTile[];
}

export interface FarmerStatTile {
  label: string;
  count: number;
}

export interface CreateAdminPayload {
  name: string;
  email: string;
  password: string;
  country: string;
  department: string;
  city: string;
  projectId: number;
  projectLeader: boolean;
}

export interface UpdateAdminPayload {
  name: string;
  projectId: number | null;
  projectLeader: boolean;
}

/**
 * Gestión de usuarios Admin vía API.
 */
@Injectable({ providedIn: 'root' })
export class AdminUsersService {
  constructor(
    private readonly api: ApiService,
    private readonly auth: AuthService
  ) {}

  async list(): Promise<AdminUser[]> {
    const token = await this.auth.getAccessToken();
    return firstValueFrom(this.api.get<AdminUser[]>('/admin/admins', { token }));
  }

  async getById(id: string): Promise<AdminUser> {
    const token = await this.auth.getAccessToken();
    return firstValueFrom(this.api.get<AdminUser>(`/admin/admins/${id}`, { token }));
  }

  async create(payload: CreateAdminPayload): Promise<AdminUser> {
    const token = await this.auth.getAccessToken();
    return firstValueFrom(this.api.post<AdminUser>('/admin/admins', payload, token));
  }

  async update(id: string, payload: UpdateAdminPayload): Promise<AdminUser> {
    const token = await this.auth.getAccessToken();
    return firstValueFrom(
      this.api.put<AdminUser>(`/admin/admins/${id}`, payload, token)
    );
  }

  async farmers(): Promise<FarmerDirectory> {
    const token = await this.auth.getAccessToken();
    return firstValueFrom(
      this.api.get<FarmerDirectory>('/admin/farmers', { token })
    );
  }

  async setActive(id: string, active: boolean): Promise<AdminUser> {
    const token = await this.auth.getAccessToken();
    return firstValueFrom(
      this.api.put<AdminUser>(`/admin/admins/${id}/active`, { active }, token)
    );
  }

  async remove(id: string): Promise<void> {
    const token = await this.auth.getAccessToken();
    await firstValueFrom(
      this.api.delete<{ ok: boolean }>(`/admin/admins/${id}`, token)
    );
  }
}
