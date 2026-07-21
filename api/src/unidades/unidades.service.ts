import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';

@Injectable()
export class UnidadesService {
  constructor(private readonly supabase: SupabaseService) {}
  private db() { return this.supabase.admin(); }

  /** Series elegibles para una RL: libres + reservadas (estas marcadas con su reserva). */
  async disponibles(productoId: string) {
    const { data: units } = await this.db().from('unidades')
      .select('id, numero_serie, estado').eq('producto_id', productoId)
      .in('estado', ['disponible', 'reservado']).order('numero_serie').limit(500);
    const list = units ?? [];
    const reservedIds = list.filter((u) => u.estado === 'reservado').map((u) => u.id);
    const resMap: Record<string, any> = {};
    if (reservedIds.length) {
      const { data: rs } = await this.db().from('reservas')
        .select('unidad_id, vendedora, sucursal_texto, sucursal:sucursales(nombre)')
        .in('unidad_id', reservedIds).in('estado', ['reservada', 'asignada']);
      for (const r of rs ?? []) resMap[r.unidad_id] = r;
    }
    const data = list.map((u) => {
      const r = resMap[u.id];
      return {
        numero_serie: u.numero_serie,
        reservada: u.estado === 'reservado',
        reserva_para: r ? (((r.sucursal as any)?.nombre) ?? r.sucursal_texto ?? 'Otro') : null,
        reserva_vendedora: r?.vendedora ?? null,
      };
    });
    return { data };
  }

  async porProducto(productoId: string) {
    const { data: units } = await this.db().from('unidades')
      .select('id, numero_serie, estado, solicitud:solicitudes(codigo_rl)')
      .eq('producto_id', productoId).order('numero_serie').limit(1000);
    const list = units ?? [];
    const reservedIds = list.filter((u) => u.estado === 'reservado').map((u) => u.id);
    const resMap: Record<string, any> = {};
    if (reservedIds.length) {
      const { data: rs } = await this.db().from('reservas')
        .select('unidad_id, vendedora, sucursal_texto, sucursal:sucursales(nombre)')
        .in('unidad_id', reservedIds).in('estado', ['reservada', 'asignada']);
      for (const r of rs ?? []) resMap[r.unidad_id] = r;
    }
    return {
      data: list.map((u) => {
        const r = resMap[u.id];
        return {
          numero_serie: u.numero_serie, estado: u.estado, solicitud: u.solicitud,
          reserva_para: r ? (((r.sucursal as any)?.nombre) ?? r.sucursal_texto ?? 'Otro') : null,
          reserva_vendedora: r?.vendedora ?? null,
        };
      }),
    };
  }

  async buscar(serie: string) {
    const c = (serie ?? '').trim();
    if (!c) throw new BadRequestException('Falta el número de serie');
    const { data } = await this.db().from('unidades')
      .select('id, numero_serie, estado, producto:productos(sku, nombre), bodega:bodegas(nombre), solicitud:solicitudes(codigo_rl, estado), updated_at')
      .eq('numero_serie', c);
    if (!data || !data.length) throw new NotFoundException(`Serie no encontrada: ${c}`);
    const unidadIds = data.map((u: any) => u.id);
    const { data: rs } = await this.db().from('reservas')
      .select('unidad_id, vendedora, sucursal_texto, estado, fecha_limite, sucursal:sucursales(nombre), solicitud:solicitudes(codigo_rl)')
      .in('unidad_id', unidadIds).in('estado', ['reservada', 'asignada']);
    const resMap: Record<string, any> = {};
    for (const r of rs ?? []) resMap[r.unidad_id] = r;
    const withRes = data.map((u: any) => {
      const r = resMap[u.id];
      return {
        ...u,
        reserva: r ? {
          para: ((r.sucursal as any)?.nombre) ?? r.sucursal_texto ?? 'Otro',
          vendedora: r.vendedora, estado: r.estado, fecha_limite: r.fecha_limite,
          rl: (r.solicitud as any)?.codigo_rl ?? null,
        } : null,
      };
    });
    return { data: withRes };
  }
}
