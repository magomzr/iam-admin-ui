import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { ApiService, User, Role } from '../../core/services/api.service';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  imports: [DatePipe, FormsModule],
  selector: 'app-users',
  standalone: true,
  templateUrl: './users.component.html',
  styleUrl: './users.component.scss',
})
export class UsersComponent implements OnInit {
  private readonly api = inject(ApiService);

  users = signal<User[]>([]);
  roles = signal<Role[]>([]);
  loading = signal(true);
  error = signal<string | null>(null);

  // Create user
  newEmail = signal('');
  newPassword = signal('');
  creating = signal(false);

  // Selected user panel
  selectedUser = signal<User | null>(null);
  userRoles = signal<Role[]>([]);
  selectedRoleID = signal('');
  assigning = signal(false);
  loadingRoles = signal(false);

  availableRoles = computed(() => {
    const assigned = new Set(this.userRoles().map((r) => r.id));
    return this.roles().filter((r) => !assigned.has(r.id));
  });

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const [users, roles] = await Promise.all([this.api.getUsers(), this.api.getRoles()]);
      this.users.set(users);
      this.roles.set(roles);
    } catch {
      this.error.set('Failed to load data');
    } finally {
      this.loading.set(false);
    }
  }

  async createUser(): Promise<void> {
    this.creating.set(true);
    this.error.set(null);
    try {
      await this.api.createUser(this.newEmail().trim(), this.newPassword());
      this.newEmail.set('');
      this.newPassword.set('');
      await this.load();
    } catch {
      this.error.set('Failed to create user');
    } finally {
      this.creating.set(false);
    }
  }

  async selectUser(user: User): Promise<void> {
    this.selectedUser.set(user);
    this.selectedRoleID.set('');
    this.loadingRoles.set(true);
    try {
      this.userRoles.set(await this.api.getUserRoles(user.id));
    } catch {
      this.error.set('Failed to load user roles');
    } finally {
      this.loadingRoles.set(false);
    }
  }

  closePanel(): void {
    this.selectedUser.set(null);
    this.userRoles.set([]);
  }

  async assignRole(): Promise<void> {
    const user = this.selectedUser();
    const roleID = this.selectedRoleID();
    if (!user || !roleID) return;

    this.assigning.set(true);
    try {
      await this.api.assignRoleToUser(user.id, roleID);
      this.selectedRoleID.set('');
      this.userRoles.set(await this.api.getUserRoles(user.id));
    } catch {
      this.error.set('Failed to assign role');
    } finally {
      this.assigning.set(false);
    }
  }

  async revokeRole(roleID: string): Promise<void> {
    const user = this.selectedUser();
    if (!user) return;
    try {
      await this.api.revokeRoleFromUser(user.id, roleID);
      this.userRoles.set(await this.api.getUserRoles(user.id));
    } catch {
      this.error.set('Failed to revoke role');
    }
  }

  async toggleActive(user: User): Promise<void> {
    this.error.set(null);
    try {
      if (user.is_active) {
        await this.api.deactivateUser(user.id);
      } else {
        await this.api.activateUser(user.id);
      }
      await this.load();
    } catch {
      this.error.set('Failed to update user status');
    }
  }
}
