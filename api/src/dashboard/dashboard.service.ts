import { Injectable } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';

const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
const AREA_LBL: Record<string, string> = {
  venta_directa: 'Venta directa', agente_region: 'Agentes región',
  aereo: 'Aéreo urgente', mantencion: 'Mantención', devolucion: 'Devoluciones',
};
const diasMes = (y: number, m: number) => new Date(y, m, 0).getDate();

@Injectable()
export class DashboardService {
  constructor(private readonly supabase: SupabaseService) {}
  private db() { return this.supabase.admin(); }

  /** Detalle de las RL finalizadas hoy (ventas/devoluciones/mantención) con sus montos. */
  async hoy() {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
    const { data: sols } = await this.db().from('solicitudes')
      .select('id, codigo_rl, tipo_area, estado, fecha_despacho, sucursal_destino_id')
      .in('estado', ['despachado', 'devuelto']).gte('fecha_despacho', todayStart)
      .is('deleted_at', null).order('fecha_despacho', { ascending: false });
    const ids = (sols ?? []).map((s) => s.id);
    const montos: Record<string, number> = {};
    if (ids.length) {
      const { data: lns } = await this.db().from('solicitud_lineas')
        .select('solicitud_id, cantidad_pickeada, precio_unitario_clp').in('solicitud_id', ids);
      for (const l of lns ?? []) {
        montos[l.solicitud_id] = (montos[l.solicitud_id] ?? 0) + Number(l.cantidad_pickeada) * Number(l.precio_unitario_clp);
      }
    }
    const sucIds = [...new Set((sols ?? []).map((s) => s.sucursal_destino_id).filter(Boolean))];
    let sucMap: Record<string, string> = {};
    if (sucIds.length) {
      const { data: sucs } = await this.db().from('sucursales').select('id, nombre').in('id', sucIds as string[]);
      sucMap = Object.fromEntries((sucs ?? []).map((x) => [x.id, x.nombre]));
    }
    const items = (sols ?? []).map((s) => ({
      id: s.id, codigo_rl: s.codigo_rl, tipo_area: s.tipo_area, estado: s.estado,
      sucursal_nombre: sucMap[s.sucursal_destino_id] ?? null,
      fecha_despacho: s.fecha_despacho, monto: Math.round(montos[s.id] ?? 0),
    }));
    const total_ventas = items.filter((i) => i.estado === 'despachado' && i.tipo_area !== 'devolucion').reduce((a, b) => a + b.monto, 0);
    const total_devoluciones = items.filter((i) => i.estado === 'devuelto').reduce((a, b) => a + b.monto, 0);
    return { fecha: todayStart.slice(0, 10), items, total_ventas, total_devoluciones };
  }

  async resumen() {
    const now = new Date();
    const y = now.getFullYear();
    const mo = now.getMonth() + 1;
    const day = now.getDate();
    const todayStart = new Date(y, now.getMonth(), day).toISOString();

    // 1) Ventas de hoy con despacho confirmado (operacional)
    const { data: hoyRls } = await this.db().from('solicitudes')
      .select('id, tipo_area').eq('estado', 'despachado')
      .gte('fecha_despacho', todayStart).is('deleted_at', null);
    const outIds = (hoyRls ?? []).filter((r) => r.tipo_area !== 'devolucion').map((r) => r.id);
    let hoy = 0;
    if (outIds.length) {
      const { data: lns } = await this.db().from('solicitud_lineas')
        .select('cantidad_pickeada, precio_unitario_clp').in('solicitud_id', outIds);
      hoy = (lns ?? []).reduce((s, l) => s + Number(l.cantidad_pickeada) * Number(l.precio_unitario_clp), 0);
    }

    // 2) Serie mensual
    const { data: men } = await this.db().from('vw_ventas_mensual').select('*');
    const m2025 = Array(12).fill(0);
    const m2026 = Array(12).fill(0);
    for (const r of men ?? []) {
      if (r.anio === 2025) m2025[r.mes - 1] = Number(r.neto);
      else if (r.anio === 2026) m2026[r.mes - 1] = Number(r.neto);
    }
    const anioAnterior = m2025.reduce((a, b) => a + b, 0);
    const ytd2026 = m2026.reduce((a, b) => a + b, 0);

    const prevMonth = mo === 1 ? 12 : mo - 1;
    const prevYear = mo === 1 ? y - 1 : y;
    const mesAnteriorMonto = prevYear === 2026 ? m2026[prevMonth - 1] : prevYear === 2025 ? m2025[prevMonth - 1] : 0;

    // Proyección: forma estacional del 2025 aplicada al run-rate 2026
    const shape = anioAnterior > 0 ? m2025.map((v) => v / anioAnterior) : Array(12).fill(1 / 12);
    const elapsed = shape.slice(0, mo - 1).reduce((a, b) => a + b, 0) + shape[mo - 1] * (day / diasMes(y, mo));
    const full2026 = elapsed > 0 ? ytd2026 / elapsed : 0;
    const proy: (number | null)[] = Array(12).fill(null);
    for (let i = mo - 1; i < 12; i++) proy[i] = Math.round(full2026 * shape[i]);

    // 3) Por área — 2025 y 2026
    const mapArea = (rows: any[]) => (rows ?? [])
      .filter((a) => a.tipo_area !== 'devolucion' && Number(a.bruto) > 0)
      .map((a) => ({ area: AREA_LBL[a.tipo_area] ?? a.tipo_area, monto: Number(a.bruto) }))
      .sort((x, z) => z.monto - x.monto);
    const { data: ar25 } = await this.db().from('vw_ventas_area').select('*').eq('anio', 2025);
    const { data: ar26 } = await this.db().from('vw_ventas_area').select('*').eq('anio', 2026);
    const por_area = mapArea(ar25 ?? []);
    const por_area_2026 = mapArea(ar26 ?? []);
    const sumBruto = (rows: any[]) => (rows ?? []).reduce((acc, x) => acc + Number(x.bruto || 0), 0);
    const sumDevol = (rows: any[]) => (rows ?? []).reduce((acc, x) => acc + Number(x.devoluciones || 0), 0);
    const bruto_2025 = sumBruto(ar25 ?? []); const devol_2025 = sumDevol(ar25 ?? []);
    const bruto_2026 = sumBruto(ar26 ?? []); const devol_2026 = sumDevol(ar26 ?? []);

    // 4) Por sucursal — 2025 y 2026
    const { data: su25 } = await this.db().from('vw_ventas_sucursal').select('*').eq('anio', 2025);
    const { data: su26 } = await this.db().from('vw_ventas_sucursal').select('*').eq('anio', 2026);
    const sucIds = [...new Set(
      [...(su25 ?? []), ...(su26 ?? [])].map((s) => s.sucursal_id).filter(Boolean),
    )];
    let sucMap: Record<string, string> = {};
    if (sucIds.length) {
      const { data: sucs } = await this.db().from('sucursales').select('id, nombre').in('id', sucIds);
      sucMap = Object.fromEntries((sucs ?? []).map((s) => [s.id, s.nombre]));
    }
    const mapSuc = (rows: any[]) => (rows ?? [])
      .filter((s) => Number(s.bruto) > 0)
      .map((s) => ({ nombre: sucMap[s.sucursal_id] ?? '—', monto: Number(s.bruto) }))
      .sort((a, b) => b.monto - a.monto);
    const por_sucursal = mapSuc(su25 ?? []);
    const por_sucursal_2026 = mapSuc(su26 ?? []);

    return {
      hoy_despacho: Math.round(hoy),
      mes_anterior: { label: `${MESES[prevMonth - 1]} ${prevYear}`, monto: Math.round(mesAnteriorMonto) },
      anio_anterior: { label: '2025', monto: Math.round(anioAnterior) },
      ytd_2026: Math.round(ytd2026),
      proyeccion_2026: Math.round(full2026),
      crecimiento: anioAnterior > 0 ? full2026 / anioAnterior - 1 : 0,
      meses: MESES,
      m2025: m2025.map((v) => Math.round(v)),
      m2026: m2026.map((v) => Math.round(v)),
      proy,
      por_area,
      por_area_2026,
      por_sucursal,
      por_sucursal_2026,
      devol_2025: Math.round(devol_2025), devol_2026: Math.round(devol_2026),
      bruto_2025: Math.round(bruto_2025), bruto_2026: Math.round(bruto_2026),
      neto_2025: Math.round(bruto_2025 - devol_2025), neto_2026: Math.round(bruto_2026 - devol_2026),
    };
  }
}
