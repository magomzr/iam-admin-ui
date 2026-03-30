import { Component, inject, signal, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService, Permission } from '../../core/services/api.service';

@Component({
  selector: 'app-permissions',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './permissions.component.html',
  styleUrl: './permissions.component.scss',
})
export class PermissionsComponent implements OnInit {
  private readonly api = inject(ApiService);

  permissions = signal<Permission[]>([]);
  loading = signal(true);
  error = signal<string | null>(null);

  newAction = signal('');
  newResource = signal('');
  creating = signal(false);

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      this.permissions.set(await this.api.getPermissions());
    } catch {
      this.error.set('Failed to load permissions');
    } finally {
      this.loading.set(false);
    }
  }

  async createPermission(): Promise<void> {
    const action = this.newAction().trim();
    const resource = this.newResource().trim();
    if (!action || !resource) return;

    this.creating.set(true);
    this.error.set(null);
    try {
      const perm = await this.api.createPermission(action, resource);
      this.permissions.update((perms) => [...perms, perm]);
      this.newAction.set('');
      this.newResource.set('');
    } catch {
      this.error.set('Failed to create permission');
    } finally {
      this.creating.set(false);
    }
  }

  async deletePermission(id: string): Promise<void> {
    if (!confirm('Delete this permission?')) return;
    try {
      await this.api.deletePermission(id);
      this.permissions.update((perms) => perms.filter((p) => p.id !== id));
    } catch {
      this.error.set('Failed to delete permission');
    }
  }

  grouped(): Record<string, Permission[]> {
    return this.permissions().reduce(
      (acc, perm) => {
        if (!acc[perm.resource]) acc[perm.resource] = [];
        acc[perm.resource].push(perm);
        return acc;
      },
      {} as Record<string, Permission[]>,
    );
  }

  resources(): string[] {
    return Object.keys(this.grouped()).sort();
  }
}
