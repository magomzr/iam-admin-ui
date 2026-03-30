import { Component, inject, signal, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService, Role, Permission } from '../../core/services/api.service';
import { DatePipe } from '@angular/common';

@Component({
  selector: 'app-roles',
  standalone: true,
  imports: [FormsModule, DatePipe],
  templateUrl: './roles.component.html',
  styleUrl: './roles.component.scss',
})
export class RolesComponent implements OnInit {
  private readonly api = inject(ApiService);

  roles = signal<Role[]>([]);
  allPermissions = signal<Permission[]>([]);
  rolePermissions = signal<Permission[]>([]);
  loading = signal(true);
  error = signal<string | null>(null);

  selectedRole = signal<Role | null>(null);
  newRoleName = signal('');
  newRoleDescription = signal('');
  selectedPermissionID = signal('');
  creating = signal(false);
  assigning = signal(false);

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const [roles, permissions] = await Promise.all([
        this.api.getRoles(),
        this.api.getPermissions(),
      ]);
      this.roles.set(roles);
      this.allPermissions.set(permissions);
    } catch {
      this.error.set('Failed to load data');
    } finally {
      this.loading.set(false);
    }
  }

  async selectRole(role: Role): Promise<void> {
    this.selectedRole.set(role);
    this.selectedPermissionID.set('');
    try {
      const perms = await this.api.getRolePermissions(role.id);
      this.rolePermissions.set(perms);
    } catch {
      this.error.set('Failed to load role permissions');
    }
  }

  closePanel(): void {
    this.selectedRole.set(null);
    this.rolePermissions.set([]);
  }

  async createRole(): Promise<void> {
    const name = this.newRoleName().trim();
    if (!name) return;

    this.creating.set(true);
    this.error.set(null);
    try {
      const role = await this.api.createRole(name, this.newRoleDescription().trim() || undefined);
      this.roles.update((roles) => [...roles, role]);
      this.newRoleName.set('');
      this.newRoleDescription.set('');
    } catch {
      this.error.set('Failed to create role');
    } finally {
      this.creating.set(false);
    }
  }

  async deleteRole(id: string): Promise<void> {
    if (!confirm('Delete this role?')) return;
    try {
      await this.api.deleteRole(id);
      this.roles.update((roles) => roles.filter((r) => r.id !== id));
      if (this.selectedRole()?.id === id) this.closePanel();
    } catch {
      this.error.set('Failed to delete role');
    }
  }

  async assignPermission(): Promise<void> {
    const role = this.selectedRole();
    const permID = this.selectedPermissionID();
    if (!role || !permID) return;

    this.assigning.set(true);
    try {
      await this.api.assignPermissionToRole(role.id, permID);
      const perm = this.allPermissions().find((p) => p.id === permID);
      if (perm) this.rolePermissions.update((perms) => [...perms, perm]);
      this.selectedPermissionID.set('');
    } catch {
      this.error.set('Failed to assign permission');
    } finally {
      this.assigning.set(false);
    }
  }

  async revokePermission(permID: string): Promise<void> {
    const role = this.selectedRole();
    if (!role) return;
    try {
      await this.api.revokePermissionFromRole(role.id, permID);
      this.rolePermissions.update((perms) => perms.filter((p) => p.id !== permID));
    } catch {
      this.error.set('Failed to revoke permission');
    }
  }

  availablePermissions(): Permission[] {
    const assigned = new Set(this.rolePermissions().map((p) => p.id));
    return this.allPermissions().filter((p) => !assigned.has(p.id));
  }
}
