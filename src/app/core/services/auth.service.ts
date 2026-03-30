import { Injectable, computed, signal } from '@angular/core';
import { Router } from '@angular/router';
import { environment } from '../../../environments/environment';

interface TokenPayload {
  sub: string;
  email: string;
  permissions: string[];
  exp: number;
}

interface LoginResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly ACCESS_TOKEN_KEY = 'iam_access_token';
  private readonly REFRESH_TOKEN_KEY = 'iam_refresh_token';

  // Estado central — todo deriva de este signal
  private readonly _accessToken = signal<string | null>(
    localStorage.getItem(this.ACCESS_TOKEN_KEY),
  );

  // Computeds — se recalculan automáticamente cuando _accessToken cambia
  readonly isLoggedIn = computed(() => this._accessToken() !== null);

  readonly currentUser = computed(() => {
    const token = this._accessToken();
    if (!token) return null;
    return this.parsePayload(token);
  });

  readonly permissions = computed(() => {
    return this.currentUser()?.permissions ?? [];
  });

  constructor(private router: Router) {}

  async login(email: string, password: string): Promise<void> {
    const res = await fetch(`${environment.apiUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error ?? 'Login failed');
    }

    const data: LoginResponse = await res.json();
    this.setTokens(data.access_token, data.refresh_token);
    await this.router.navigate(['/users']);
  }

  async logout(): Promise<void> {
    const token = this._accessToken();
    if (token) {
      // Best effort — no bloqueamos el logout si falla
      fetch(`${environment.apiUrl}/auth/logout`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    }

    this.clearTokens();
    await this.router.navigate(['/login']);
  }

  async refresh(): Promise<boolean> {
    const refreshToken = localStorage.getItem(this.REFRESH_TOKEN_KEY);
    if (!refreshToken) return false;

    const res = await fetch(`${environment.apiUrl}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: refreshToken }),
    });

    if (!res.ok) {
      this.clearTokens();
      return false;
    }

    const data: LoginResponse = await res.json();
    this.setTokens(data.access_token, data.refresh_token);
    return true;
  }

  getAccessToken(): string | null {
    return this._accessToken();
  }

  hasPermission(permission: string): boolean {
    return this.permissions().includes(permission);
  }

  isTokenExpired(): boolean {
    const user = this.currentUser();
    if (!user) return true;
    return Date.now() >= user.exp * 1000;
  }

  private setTokens(accessToken: string, refreshToken: string): void {
    localStorage.setItem(this.ACCESS_TOKEN_KEY, accessToken);
    localStorage.setItem(this.REFRESH_TOKEN_KEY, refreshToken);
    this._accessToken.set(accessToken);
  }

  private clearTokens(): void {
    localStorage.removeItem(this.ACCESS_TOKEN_KEY);
    localStorage.removeItem(this.REFRESH_TOKEN_KEY);
    this._accessToken.set(null);
  }

  private parsePayload(token: string): TokenPayload | null {
    try {
      const payload = token.split('.')[1];
      return JSON.parse(atob(payload)) as TokenPayload;
    } catch {
      return null;
    }
  }
}
