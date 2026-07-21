import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';
import { CrearReservaDto } from './dto/reserva.dto';
import { UsuarioActual } from '../auth/current-user.decorator';

@Injectable()
export class ReservasService {
  constructor(private readonly supabase: SupabaseService) {}
  private db() { return this.supabase.admin(); }
  private now() { return new Date().toISOString(); }

  async list() {
    const { data } = await this.db().from('reservas')
      .select('*, producto:productos(sku, nombre), sucursal:sucursales(nombre, codigo), solicitud:solicitudes(codigo_rl, estado)')
      .order('created_at', { ascending: false }).limit(300);
    const ids = [...new Set((data ?? []).map((r) => r.created_by).filter(Boolean))];
    let mapa: Record<string, string> = {};
    if (ids.length) {
      const { data: us } = await this.db().from('usuarios').select('id, nombre').in('id', ids as string[]);
      mapa = Object.fromEntries((us ?? []).map((u) => [u.id, u.nombre]));
    }
    return { data: (data ?? []).map((r) => ({ ...r, creador: mapa[r.created_by] ?? null })) };
  }

  async sucursales() {
    const { data } = await this.db().from('sucursales')
      .select('id, codigo, nombre, tipo').eq('activo', true).order('nombre');
    return { data: data ?? [] };
  }

  async rlsAbiertas() {
    const { data } = await this.db().from('solicitudes')
      .select('id, codigo_rl, estado, tipo_area').in('estado', ['pendiente', 'en_picking'])
      .is('deleted_at', null).order('created_at', { ascending: false }).limit(200);
    return { data: data ?? [] };
  }

  async crear(dto: CrearReservaDto, user: UsuarioActual) {
    const { data: unidad } = await this.db().from('unidades')
      .select('id, estado').eq('producto_id', dto.producto_id).eq('numero_serie', dto.numero_serie.trim()).maybeSingle();
    if (!unidad) throw new NotFoundException('No existe esa serie para el producto seleccionado.');
    if (unidad.estado !== 'disponible') throw new BadRequestException(`La serie no está disponible para reservar (estado: ${unidad.estado}).`);
    if (!dto.sucursal_id && !(dto.sucursal_texto && dto.sucursal_texto.trim())) {
      throw new BadRequestException('Indica la sucursal, o el detalle si es "Otro".');
    }
    const row = {
      unidad_id: unidad.id, producto_id: dto.producto_id, numero_serie: dto.numero_serie.trim(),
      sucursal_id: dto.sucursal_id || null, sucursal_texto: dto.sucursal_texto?.trim() || null,
      vendedora: dto.vendedora.trim(), fecha_limite: dto.fecha_limite || null, nota: dto.nota?.trim() || null,
      estado: 'reservada', created_by: user?.id ?? null,
    };
    const { data, error } = await this.db().from('reservas').insert(row).select().single();
    if (error) throw new BadRequestException(error.message);
    await this.db().from('unidades').update({ estado: 'reservado', updated_at: this.now() }).eq('id', unidad.id);
    await this.audit('insert', 'reservas', data.id, null, data, user);
    return data;
  }

  async desactivar(id: string, user: UsuarioActual) {
    const { data: reserva } = await this.db().from('reservas').select('*').eq('id', id).maybeSingle();
    if (!reserva) throw new NotFoundException('Reserva no encontrada');
    if (reserva.estado === 'inactiva') throw new BadRequestException('La reserva ya está inactiva.');
    const { data, error } = await this.db().from('reservas')
      .update({ estado: 'inactiva', updated_at: this.now() }).eq('id', id).select().single();
    if (error) throw new BadRequestException(error.message);
    const { data: u } = await this.db().from('unidades').select('estado').eq('id', reserva.unidad_id).maybeSingle();
    if (u && u.estado === 'reservado') {
      await this.db().from('unidades').update({ estado: 'disponible', updated_at: this.now() }).eq('id', reserva.unidad_id);
    }
    await this.audit('update', 'reservas', id, reserva, data, user);
    return data;
  }

  async reactivar(id: string, user: UsuarioActual) {
    const { data: reserva } = await this.db().from('reservas').select('*').eq('id', id).maybeSingle();
    if (!reserva) throw new NotFoundException('Reserva no encontrada');
    if (reserva.estado !== 'inactiva') throw new BadRequestException('Solo se reactivan reservas inactivas.');
    const { data: u } = await this.db().from('unidades').select('estado').eq('id', reserva.unidad_id).maybeSingle();
    if (!u) throw new NotFoundException('La unidad ya no existe.');
    if (u.estado === 'despachado') throw new BadRequestException('La serie ya fue despachada; no se puede reactivar.');
    const { data: otra } = await this.db().from('reservas')
      .select('id').eq('unidad_id', reserva.unidad_id).in('estado', ['reservada', 'asignada']).neq('id', id).maybeSingle();
    if (otra) throw new BadRequestException('Ya existe otra reserva activa sobre esa serie.');
    const { data, error } = await this.db().from('reservas')
      .update({ estado: 'reservada', solicitud_id: null, updated_at: this.now() }).eq('id', id).select().single();
    if (error) throw new BadRequestException(error.message);
    await this.db().from('unidades').update({ estado: 'reservado', updated_at: this.now() }).eq('id', reserva.unidad_id);
    await this.audit('update', 'reservas', id, reserva, data, user);
    return data;
  }

  async asignarRl(id: string, solicitudId: string, user: UsuarioActual) {
    const { data: reserva } = await this.db().from('reservas').select('*').eq('id', id).maybeSingle();
    if (!reserva) throw new NotFoundException('Reserva no encontrada');
    if (reserva.estado !== 'reservada') throw new BadRequestException('Solo se asigna una reserva en estado "reservada".');
    const { data: sol } = await this.db().from('solicitudes')
      .select('id, codigo_rl, estado').eq('id', solicitudId).is('deleted_at', null).maybeSingle();
    if (!sol) throw new NotFoundException('RL no encontrada.');
    if (!['pendiente', 'en_picking'].includes(sol.estado)) throw new BadRequestException('La RL debe estar pendiente o en picking.');

    const { data: linea } = await this.db().from('solicitud_lineas')
      .select('*').eq('solicitud_id', solicitudId).eq('producto_id', reserva.producto_id).maybeSingle();
    if (linea) {
      const series: string[] = Array.isArray(linea.series_solicitadas) ? linea.series_solicitadas : [];
      if (!series.includes(reserva.numero_serie)) series.push(reserva.numero_serie);
      await this.db().from('solicitud_lineas')
        .update({ series_solicitadas: series, cantidad_solicitada: series.length }).eq('id', linea.id);
    } else {
      const { data: prod } = await this.db().from('productos')
        .select('precio_venta_clp, costo_clp').eq('id', reserva.producto_id).maybeSingle();
      await this.db().from('solicitud_lineas').insert({
        solicitud_id: solicitudId, producto_id: reserva.producto_id,
        cantidad_solicitada: 1, cantidad_pickeada: 0,
        series_solicitadas: [reserva.numero_serie], series: [],
        precio_unitario_clp: prod?.precio_venta_clp ?? 0, costo_unitario_clp: prod?.costo_clp ?? 0,
        estado_linea: 'pendiente',
      });
    }
    const { data, error } = await this.db().from('reservas')
      .update({ estado: 'asignada', solicitud_id: solicitudId, updated_at: this.now() }).eq('id', id).select().single();
    if (error) throw new BadRequestException(error.message);
    await this.audit('update', 'reservas', id, reserva, data, user);
    return { mensaje: `Serie asignada a la RL ${sol.codigo_rl}`, reserva: data };
  }

  private async audit(accion: 'insert' | 'update' | 'delete', tabla: string, registro_id: string, antes: unknown, despues: unknown, user: UsuarioActual) {
    await this.db().from('auditoria').insert({
      tabla, registro_id, accion, usuario_id: user?.id ?? null, valores_anteriores: antes, valores_nuevos: despues,
    });
  }
}
