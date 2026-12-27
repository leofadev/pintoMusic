import { Injectable, computed, signal } from '@angular/core';
import { environment } from '../../environments/environment';
import { User } from './models';
import { readJson, writeJson } from './storage';

const KEY = 'pm-user';

interface LoginResponse {
  status?: string;
  msg?: string;
  user?: { id: number; name: string; last_name?: string; email: string };
}

export interface RegisterData {
  name: string;
  lastName: string;
  email: string;
  password: string;
}

async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${environment.musicApi}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as T & { msg?: string };
  if (!res.ok) throw new Error(data.msg || `Error ${res.status}`);
  return data;
}

/** Cuenta opcional en la API del proyecto: solo sirve para sincronizar favoritos con el servidor */
@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly user = signal<User | null>(readJson<User | null>(KEY, null));
  readonly loggedIn = computed(() => this.user() !== null);

  async login(email: string, password: string): Promise<User> {
    const res = await post<LoginResponse>('/login', { user: { email: email.trim().toLowerCase(), password } });
    if (res.status !== 'OK' || !res.user) throw new Error(res.msg || 'Correo o contraseña incorrectos');
    const user: User = { id: res.user.id, name: res.user.name, lastName: res.user.last_name, email: res.user.email };
    this.user.set(user);
    writeJson(KEY, user);
    return user;
  }

  async register(data: RegisterData): Promise<void> {
    const email = data.email.trim().toLowerCase();
    await post('/signup', {
      user: {
        name: data.name.trim(),
        last_name: data.lastName.trim(),
        email,
        password: data.password,
        password_confirmation: data.password,
      },
    });
  }

  logout(): void {
    this.user.set(null);
    writeJson(KEY, null);
  }
}
