import { Injectable, BadRequestException } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';
import { CrearUsuarioDto, ActualizarUsuarioDto } from './dto/usuario.dto';

@Injectable()
export class UsuariosService {
  constructor(private readonly supabase: SupabaseService) {}
  private db() { return this.supabase.admin(); }

  async listar() {
    const { data } = await this.db().from('usuarios')
      .select('id, nombre, email, rol, activo, created_at').order('created_at', { ascending: true });
    return { data: data ?? [] };
  }

  private generarClave(): string {
    const chars = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ';
    const nums = '23456789';
    let p = '';
    for (let i = 0; i < 8; i++) p += chars[Math.floor(Math.random() * chars.length)];
    for (let i = 0; i < 3; i++) p += nums[Math.floor(Math.random() * nums.length)];
    return 'Klk-' + p;
  }

  async crear(dto: CrearUsuarioDto) {
    const password = dto.password && dto.password.length >= 6 ? dto.password : this.generarClave();
    const { data, error } = await this.db().auth.admin.createUser({
      email: dto.email, password, email_confirm: true,
    });
    if (error || !data?.user) throw new BadRequestException(error?.message ?? 'No se pudo crear el usuario');
    const { error: pe } = await this.db().from('usuarios').upsert(
      { id: data.user.id, nombre: dto.nombre, email: dto.email, rol: dto.rol, activo: true }, { onConflict: 'id' });
    if (pe) throw new BadRequestException(pe.message);
    return { id: data.user.id, nombre: dto.nombre, email: dto.email, rol: dto.rol, activo: true, password };
  }

  async actualizar(id: string, dto: ActualizarUsuarioDto) {
    const patch: Record<string, unknown> = {};
    if (dto.nombre !== undefined) patch.nombre = dto.nombre;
    if (dto.rol !== undefined) patch.rol = dto.rol;
    if (dto.activo !== undefined) patch.activo = dto.activo;
    const { data, error } = await this.db().from('usuarios').update(patch).eq('id', id).select().single();
    if (error) throw new BadRequestException(error.message);
    return data;
  }
}
