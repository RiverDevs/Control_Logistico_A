import { Injectable } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';

const MODULO: Record<string, string> = {
  solicitudes: 'Solicitud', solicitud_lineas: 'Línea de solicitud',
  productos: 'Producto', inventario: 'Inventario', reservas: 'Reserva', usuarios: 'Usuario',
};

@Injectable()
export class AuditoriaService {
  constructor(private readonly supabase: SupabaseService) {}
  private db() { return this.supabase.admin(); }

  private describir(r: any): string {
    const a = r.valores_anteriores || {};
    const n = r.valores_nuevos || {};
    if (r.tabla === 'solicitudes') {
      const rl = n.codigo_rl || a.codigo_rl || 'RL';
      if (r.accion === 'insert') return `Creó la ${rl}`;
      if (r.accion === 'delete') return `Envió a papelera la ${a.codigo_rl || 'RL'}`;
      if (n.restaurado) return 'Restauró una solicitud';
      if (a.estado && n.estado && a.estado !== n.estado) return `${rl}: pasó de "${a.estado}" a "${n.estado}"`;
      return `Actualizó la ${rl}`;
    }
    if (r.tabla === 'solicitud_lineas') {
      if (n.restaurado) return 'Restauró una línea';
      return 'Editó la serie solicitada de una línea';
    }
    if (r.tabla === 'productos') {
      const sku = n.sku || a.sku || 'producto';
      if (r.accion === 'insert') return `Creó el producto ${sku}`;
      if (r.accion === 'delete') return `Envió a papelera el producto ${a.sku || ''}`;
      if (n.restaurado) return 'Restauró un producto';
      const c: string[] = [];
      if (a.precio_venta_clp != null && n.precio_venta_clp != null && a.precio_venta_clp !== n.precio_venta_clp) c.push('precio');
      if (a.estado && n.estado && a.estado !== n.estado) c.push('estado');
      return `Producto ${sku}: ${c.length ? 'cambió ' + c.join(', ') : 'actualizado'}`;
    }
    if (r.tabla === 'usuarios' && n.cambio === 'contraseña') return 'Cambió su contraseña';
    if (r.tabla === 'reservas') {
      const s = n.numero_serie || a.numero_serie || 'serie';
      if (r.accion === 'insert') return `Reservó la serie ${s}`;
      if (a.estado && n.estado && a.estado !== n.estado) return `Reserva ${s}: ${a.estado} → ${n.estado}`;
      return `Actualizó la reserva de ${s}`;
    }
    return `${r.accion} en ${MODULO[r.tabla] ?? r.tabla}`;
  }

  async list(p: { tabla?: string; accion?: string; limit?: number }) {
    let q = this.db().from('auditoria')
      .select('id, tabla, registro_id, accion, usuario_id, valores_anteriores, valores_nuevos, created_at')
      .order('created_at', { ascending: false }).limit(p.limit && p.limit <= 500 ? p.limit : 150);
    if (p.tabla) q = q.eq('tabla', p.tabla);
    if (p.accion) q = q.eq('accion', p.accion);
    const { data } = await q;
    const ids = [...new Set((data ?? []).map((r) => r.usuario_id).filter(Boolean))];
    let mapa: Record<string, string> = {};
    if (ids.length) {
      const { data: users } = await this.db().from('usuarios').select('id, nombre').in('id', ids as string[]);
      mapa = Object.fromEntries((users ?? []).map((u) => [u.id, u.nombre]));
    }
    return {
      data: (data ?? []).map((r) => ({
        id: r.id, created_at: r.created_at, accion: r.accion,
        usuario: mapa[r.usuario_id] ?? 'Sistema',
        modulo: MODULO[r.tabla] ?? r.tabla,
        descripcion: this.describir(r),
      })),
    };
  }
}
