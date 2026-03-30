import { Component, inject, signal, OnInit } from '@angular/core';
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

  selectedUser = signal<User | null>(null);
  selectedRoleID = signal('');
  assigning = signal(false);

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

  selectUser(user: User): void {
    this.selectedUser.set(user);
    this.selectedRoleID.set('');
  }

  closePanel(): void {
    this.selectedUser.set(null);
  }

  async assignRole(): Promise<void> {
    const user = this.selectedUser();
    const roleID = this.selectedRoleID();
    if (!user || !roleID) return;

    this.assigning.set(true);
    try {
      await this.api.assignRoleToUser(user.id, roleID);
      this.selectedRoleID.set('');
    } catch {
      this.error.set('Failed to assign role');
    } finally {
      this.assigning.set(false);
    }
  }

  async revokeRole(userID: string, roleID: string): Promise<void> {
    try {
      await this.api.revokeRoleFromUser(userID, roleID);
    } catch {
      this.error.set('Failed to revoke role');
    }
  }
}
