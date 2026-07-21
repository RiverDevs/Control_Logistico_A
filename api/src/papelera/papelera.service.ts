import { Injectable, BadRequestException } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';
import { UsuarioActual } from '../auth/current-user.decorator';

const TABLAS = ['productos', 'solicitudes'];

@Injectable()
export class PapeleraService {
  constructor(private readonly supabase: SupabaseService) {}
  private db() { return this.supabase.admin(); }

  async listar() {
    const { data: productos } = await this.db().from('productos')
      .select('id, sku, nombre, deleted_at').not('deleted_at', 'is', null)
      .order('deleted_at', { ascending: false }).limit(100);
    const { data: solicitudes } = await this.db().from('solicitudes')
      .select('id, codigo_rl, tipo_area, deleted_at').not('deleted_at', 'is', null)
      .order('deleted_at', { ascending: false }).limit(100);
    return { productos: productos ?? [], solicitudes: solicitudes ?? [] };
  }

  async restaurar(tabla: string, id: string, user: UsuarioActual) {
    if (!TABLAS.includes(tabla)) throw new BadRequestException('Tabla no válida');
    const { data, error } = await this.db().from(tabla).update({ deleted_at: null }).eq('id', id).select().single();
    if (error) throw new BadRequestException(error.message);
    await this.db().from('auditoria').insert({
      tabla, registro_id: id, accion: 'update', usuario_id: user?.id ?? null,
      valores_anteriores: null, valores_nuevos: { restaurado: true },
    });
    return { mensaje: 'Registro restaurado', tabla, id, registro: data };
  }
}
