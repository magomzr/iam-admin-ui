import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface User {
  id: string;
  email: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  roles: { id: string; name: string }[];
}

export interface Role {
  id: string;
  name: string;
  description: string | null;
  created_at: string;
}

export interface Permission {
  id: string;
  action: string;
  resource: string;
  created_at: string;
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiUrl;

  // --- Users ---
  getUsers(): Promise<User[]> {
    return firstValueFrom(this.http.get<User[]>(`${this.base}/admin/users`));
  }

  createUser(email: string, password: string): Promise<void> {
    return firstValueFrom(
      this.http.post<void>(`${this.base}/admin/users`, { email, password }),
    );
  }

  getUserRoles(userID: string): Promise<Role[]> {
    return firstValueFrom(
      this.http.get<Role[]>(`${this.base}/admin/users/${userID}/roles`),
    );
  }

  assignRoleToUser(userID: string, roleID: string): Promise<void> {
    return firstValueFrom(
      this.http.post<void>(`${this.base}/admin/users/${userID}/roles`, { role_id: roleID }),
    );
  }

  revokeRoleFromUser(userID: string, roleID: string): Promise<void> {
    return firstValueFrom(
      this.http.delete<void>(`${this.base}/admin/users/${userID}/roles/${roleID}`),
    );
  }

  deactivateUser(userID: string): Promise<void> {
    return firstValueFrom(
      this.http.patch<void>(`${this.base}/admin/users/${userID}/deactivate`, {}),
    );
  }

  activateUser(userID: string): Promise<void> {
    return firstValueFrom(
      this.http.patch<void>(`${this.base}/admin/users/${userID}/activate`, {}),
    );
  }

  // --- Roles ---
  getRoles(): Promise<Role[]> {
    return firstValueFrom(this.http.get<Role[]>(`${this.base}/admin/roles`));
  }

  createRole(name: string, description?: string): Promise<Role> {
    return firstValueFrom(this.http.post<Role>(`${this.base}/admin/roles`, { name, description }));
  }

  deleteRole(id: string): Promise<void> {
    return firstValueFrom(this.http.delete<void>(`${this.base}/admin/roles/${id}`));
  }

  assignPermissionToRole(roleID: string, permissionID: string): Promise<void> {
    return firstValueFrom(
      this.http.post<void>(`${this.base}/admin/roles/${roleID}/permissions`, {
        permission_id: permissionID,
      }),
    );
  }

  revokePermissionFromRole(roleID: string, permissionID: string): Promise<void> {
    return firstValueFrom(
      this.http.delete<void>(`${this.base}/admin/roles/${roleID}/permissions/${permissionID}`),
    );
  }

  getRolePermissions(roleID: string): Promise<Permission[]> {
    return firstValueFrom(
      this.http.get<Permission[]>(`${this.base}/admin/roles/${roleID}/permissions`),
    );
  }

  // --- Permissions ---
  getPermissions(): Promise<Permission[]> {
    return firstValueFrom(this.http.get<Permission[]>(`${this.base}/admin/permissions`));
  }

  createPermission(action: string, resource: string): Promise<Permission> {
    return firstValueFrom(
      this.http.post<Permission>(`${this.base}/admin/permissions`, { action, resource }),
    );
  }

  deletePermission(id: string): Promise<void> {
    return firstValueFrom(this.http.delete<void>(`${this.base}/admin/permissions/${id}`));
  }
}
