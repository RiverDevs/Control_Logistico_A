import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

/**
 * Encapsula el acceso a Supabase.
 *  - admin(): service-role (omite RLS) para tareas del backend.
 *  - anon():  clave publishable, para operaciones de auth (login).
 *  - forUser(token): en el contexto del usuario, respeta las politicas RLS.
 */
@Injectable()
export class SupabaseService implements OnModuleInit {
  private url = '';
  private anonKey = '';
  private serviceClient!: SupabaseClient;
  private anonClient!: SupabaseClient;

  constructor(private readonly config: ConfigService) {}

  onModuleInit() {
    this.url = this.config.getOrThrow<string>('SUPABASE_URL');
    this.anonKey = this.config.getOrThrow<string>('SUPABASE_ANON_KEY');
    const serviceKey = this.config.getOrThrow<string>('SUPABASE_SERVICE_ROLE_KEY');

    const opts = { auth: { autoRefreshToken: false, persistSession: false } };
    this.serviceClient = createClient(this.url, serviceKey, opts);
    this.anonClient = createClient(this.url, this.anonKey, opts);
  }

  admin(): SupabaseClient {
    return this.serviceClient;
  }

  anon(): SupabaseClient {
    return this.anonClient;
  }

  forUser(accessToken: string): SupabaseClient {
    return createClient(this.url, this.anonKey, {
      global: { headers: { Authorization: `Bearer ${accessToken}` } },
      auth: { autoRefreshToken: false, persistSession: false },
    });
  }
}
