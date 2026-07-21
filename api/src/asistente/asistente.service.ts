import { Injectable, BadRequestException, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SupabaseService } from '../supabase/supabase.service';
import { MensajeDto } from './dto/pregunta.dto';

const AREA: Record<string, string> = {
  venta_directa: 'Venta directa (140)', agente_region: 'Agentes región (180)',
  devolucion: 'Devoluciones (200)', aereo: 'Aéreo urgente (220)', mantencion: 'Mantención (240)',
};

/** Herramientas de SOLO LECTURA que el modelo puede invocar. */
const TOOLS_BASE = [
  {
    type: 'function',
    function: {
      name: 'consultar_stock',
      description: 'Busca productos del inventario por SKU, nombre o código de barra. Devuelve stock disponible, ubicación en bodega, series disponibles y estado de reposición.',
      parameters: {
        type: 'object',
        properties: { busqueda: { type: 'string', description: 'SKU, nombre o código de barra del producto' } },
        required: ['busqueda'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'consultar_rl',
      description: 'Devuelve el seguimiento completo de una RL por su código: estado actual, área, sucursal destino, fechas del ciclo (creación, activación, picking, despacho), productos, series y bultos.',
      parameters: {
        type: 'object',
        properties: { codigo_rl: { type: 'string', description: 'Código de la RL (15 dígitos)' } },
        required: ['codigo_rl'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'listar_rls',
      description: 'Lista las RL más recientes, opcionalmente filtradas por estado (pendiente, en_picking, preparado, despachado, devuelto).',
      parameters: {
        type: 'object',
        properties: {
          estado: { type: 'string', description: 'Estado a filtrar (opcional)' },
          limite: { type: 'number', description: 'Cuántas devolver (por defecto 10)' },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'buscar_serie',
      description: 'Ubica un número de serie: producto, estado (disponible, reservado, despachado), la RL asociada y si está reservada para alguna sucursal.',
      parameters: {
        type: 'object',
        properties: { numero_serie: { type: 'string', description: 'Número de serie a rastrear' } },
        required: ['numero_serie'],
      },
    },
  },
];

/** Herramientas de VENTAS — exclusivas del rol gerente/administrador. */
const TOOLS_VENTAS = [
  {
    type: 'function',
    function: {
      name: 'ventas_resumen',
      description: 'Resumen de ventas de un año: ventas brutas, devoluciones, ventas netas, desglose por mes y comparación con el año anterior.',
      parameters: {
        type: 'object',
        properties: { anio: { type: 'number', description: 'Año a consultar. Si se omite, el año actual.' } },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'ventas_por_sucursal',
      description: 'Ventas de un año desglosadas por sucursal (brutas, devoluciones y netas).',
      parameters: {
        type: 'object',
        properties: { anio: { type: 'number', description: 'Año a consultar. Si se omite, el año actual.' } },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'ventas_por_area',
      description: 'Ventas de un año desglosadas por área (venta directa, agentes de región, aéreo, mantención).',
      parameters: {
        type: 'object',
        properties: { anio: { type: 'number', description: 'Año a consultar. Si se omite, el año actual.' } },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'consultar_precio',
      description: 'Precio de venta, costo y margen de uno o varios productos. Información económica, solo gerencia.',
      parameters: {
        type: 'object',
        properties: { busqueda: { type: 'string', description: 'SKU, nombre o código de barra del producto' } },
        required: ['busqueda'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'ventas_de_hoy',
      description: 'Movimientos económicos de hoy: RL despachadas y devoluciones procesadas, con sus montos.',
      parameters: { type: 'object', properties: {} },
    },
  },
];

@Injectable()
export class AsistenteService {
  constructor(private readonly supabase: SupabaseService, private readonly config: ConfigService) {}
  private db() { return this.supabase.admin(); }

  private cfg() {
    return {
      baseUrl: this.config.get<string>('LLM_BASE_URL') ?? 'https://api.groq.com/openai/v1',
      apiKey: this.config.get<string>('LLM_API_KEY') ?? '',
      model: this.config.get<string>('LLM_MODEL') ?? 'llama-3.3-70b-versatile',
    };
  }

  /** Limpia caracteres que rompen la sintaxis or() de PostgREST. */
  private limpiar(t: string) { return (t ?? '').replace(/[,()*]/g, ' ').trim().slice(0, 60); }

  // ---------------- Herramientas (solo lectura) ----------------
  private async consultarStock(busqueda: string) {
    const q = this.limpiar(busqueda);
    if (!q) return { error: 'Búsqueda vacía' };
    const { data: prods } = await this.db().from('productos')
      .select('id, sku, nombre, codigo_barra, requiere_serie, stock_minimo, punto_reorden')
      .or(`sku.ilike.%${q}%,nombre.ilike.%${q}%,codigo_barra.ilike.%${q}%`)
      .is('deleted_at', null).limit(5);
    if (!prods?.length) return { resultado: `No se encontraron productos para "${busqueda}".` };
    const ids = prods.map((p) => p.id);
    const { data: inv } = await this.db().from('inventario')
      .select('producto_id, cantidad, ubicacion_fisica').in('producto_id', ids);
    const { data: disp } = await this.db().from('vw_series_disponibles')
      .select('producto_id, disponibles').in('producto_id', ids);
    const mapInv: Record<string, { cant: number; ubic: string | null }> = {};
    for (const r of inv ?? []) {
      const cur = mapInv[r.producto_id] ?? { cant: 0, ubic: null };
      cur.cant += Number(r.cantidad ?? 0);
      if (!cur.ubic && r.ubicacion_fisica) cur.ubic = r.ubicacion_fisica;
      mapInv[r.producto_id] = cur;
    }
    const mapDisp = Object.fromEntries((disp ?? []).map((d) => [d.producto_id, Number(d.disponibles)]));
    return {
      productos: prods.map((p) => {
        const stock = p.requiere_serie ? (mapDisp[p.id] ?? 0) : (mapInv[p.id]?.cant ?? 0);
        const min = Number(p.stock_minimo ?? 0);
        const reorden = Number(p.punto_reorden ?? 0);
        return {
          sku: p.sku, producto: p.nombre, codigo_barra: p.codigo_barra,
          stock_disponible: stock,
          ubicacion: mapInv[p.id]?.ubic ?? 'sin ubicación registrada',
          maneja_series: p.requiere_serie,
          estado: stock <= min ? 'CRÍTICO' : stock <= reorden ? 'Reponer' : 'OK',
        };
      }),
    };
  }

  private async consultarRl(codigoRl: string) {
    const cod = this.limpiar(codigoRl);
    const { data: sol } = await this.db().from('solicitudes')
      .select('*').eq('codigo_rl', cod).is('deleted_at', null).maybeSingle();
    if (!sol) return { resultado: `No existe la RL ${codigoRl}.` };
    const { data: lineas } = await this.db().from('solicitud_lineas')
      .select('cantidad_solicitada, cantidad_pickeada, series_solicitadas, series, producto:productos(sku, nombre)')
      .eq('solicitud_id', sol.id);
    const { data: bultos } = await this.db().from('bultos')
      .select('numero, peso_kg, largo_cm, ancho_cm, alto_cm').eq('solicitud_id', sol.id).order('numero');
    let sucursal: string | null = null;
    if (sol.sucursal_destino_id) {
      const { data: s } = await this.db().from('sucursales').select('nombre').eq('id', sol.sucursal_destino_id).maybeSingle();
      sucursal = s?.nombre ?? null;
    }
    return {
      codigo_rl: sol.codigo_rl,
      estado: sol.estado,
      area: AREA[sol.tipo_area] ?? sol.tipo_area,
      sucursal_destino: sucursal ?? 'no aplica',
      prioridad: sol.prioridad,
      envio_directo_maquina: !!sol.envio_directo,
      nota_para_bodega: sol.nota_bodega ?? null,
      fechas: {
        creada: sol.created_at, activada: sol.fecha_activacion,
        picking_cerrado: sol.fecha_pickeo, despachada: sol.fecha_despacho,
      },
      productos: (lineas ?? []).map((l: any) => ({
        sku: l.producto?.sku, producto: l.producto?.nombre,
        solicitado: l.cantidad_solicitada, pickeado: l.cantidad_pickeada,
        pendiente: Number(l.cantidad_solicitada) - Number(l.cantidad_pickeada ?? 0),
        series_solicitadas: l.series_solicitadas, series_pickeadas: l.series,
      })),
      bultos: (bultos ?? []).map((b) => ({
        numero: b.numero, peso_kg: b.peso_kg,
        medidas_cm: [b.largo_cm, b.ancho_cm, b.alto_cm].filter(Boolean).join(' x ') || null,
      })),
    };
  }

  private async listarRls(estado?: string, limite?: number) {
    let q = this.db().from('solicitudes')
      .select('codigo_rl, estado, tipo_area, prioridad, created_at, fecha_despacho, sucursal_destino_id')
      .is('deleted_at', null).order('created_at', { ascending: false })
      .limit(Math.min(Math.max(Number(limite) || 10, 1), 25));
    if (estado) q = q.eq('estado', this.limpiar(estado));
    const { data } = await q;
    if (!data?.length) return { resultado: 'No hay RL que cumplan ese criterio.' };
    const sucIds = [...new Set(data.map((s) => s.sucursal_destino_id).filter(Boolean))];
    let sucMap: Record<string, string> = {};
    if (sucIds.length) {
      const { data: sucs } = await this.db().from('sucursales').select('id, nombre').in('id', sucIds as string[]);
      sucMap = Object.fromEntries((sucs ?? []).map((x) => [x.id, x.nombre]));
    }
    return {
      total: data.length,
      rls: data.map((s) => ({
        codigo_rl: s.codigo_rl, estado: s.estado, area: AREA[s.tipo_area] ?? s.tipo_area,
        sucursal: sucMap[s.sucursal_destino_id] ?? null, prioridad: s.prioridad,
        creada: s.created_at, despachada: s.fecha_despacho,
      })),
    };
  }

  private async buscarSerie(numeroSerie: string) {
    const serie = this.limpiar(numeroSerie);
    const { data: unidades } = await this.db().from('unidades')
      .select('id, numero_serie, estado, producto:productos(sku, nombre), solicitud:solicitudes(codigo_rl, estado)')
      .eq('numero_serie', serie);
    if (!unidades?.length) return { resultado: `No se encontró la serie ${numeroSerie}.` };
    const ids = unidades.map((u: any) => u.id);
    const { data: res } = await this.db().from('reservas')
      .select('unidad_id, vendedora, sucursal_texto, estado, fecha_limite, sucursal:sucursales(nombre)')
      .in('unidad_id', ids).in('estado', ['reservada', 'asignada']);
    const mapRes: Record<string, any> = {};
    for (const r of res ?? []) mapRes[r.unidad_id] = r;
    return {
      unidades: unidades.map((u: any) => {
        const r = mapRes[u.id];
        return {
          serie: u.numero_serie, producto: u.producto?.nombre, sku: u.producto?.sku,
          estado: u.estado, rl_asociada: u.solicitud?.codigo_rl ?? null,
          reserva: r ? { para: r.sucursal?.nombre ?? r.sucursal_texto ?? 'Otro', vendedora: r.vendedora, estado: r.estado, fecha_limite: r.fecha_limite } : null,
        };
      }),
    };
  }

  // ---------------- Ventas (solo gerente) ----------------
  private sum(rows: any[] | null, campo: string) {
    return (rows ?? []).reduce((a: number, x: any) => a + Number(x[campo] || 0), 0);
  }

  private async ventasResumen(anio?: number) {
    const y = Number(anio) || new Date().getFullYear();
    const { data: ar } = await this.db().from('vw_ventas_area').select('*').eq('anio', y);
    const { data: arPrev } = await this.db().from('vw_ventas_area').select('*').eq('anio', y - 1);
    const { data: men } = await this.db().from('vw_ventas_mensual').select('*').eq('anio', y).order('mes');
    const bruto = this.sum(ar, 'bruto'), devol = this.sum(ar, 'devoluciones');
    const bPrev = this.sum(arPrev, 'bruto'), dPrev = this.sum(arPrev, 'devoluciones');
    return {
      anio: y, moneda: 'CLP',
      ventas_brutas: Math.round(bruto),
      devoluciones: Math.round(devol),
      ventas_netas: Math.round(bruto - devol),
      anio_anterior: { anio: y - 1, ventas_netas: Math.round(bPrev - dPrev) },
      por_mes: (men ?? []).map((m: any) => ({ mes: m.mes, neto: Math.round(Number(m.neto || 0)) })),
    };
  }

  private async ventasPorSucursal(anio?: number) {
    const y = Number(anio) || new Date().getFullYear();
    const { data } = await this.db().from('vw_ventas_sucursal').select('*').eq('anio', y);
    const ids = (data ?? []).map((x: any) => x.sucursal_id).filter(Boolean);
    let mapa: Record<string, string> = {};
    if (ids.length) {
      const { data: sucs } = await this.db().from('sucursales').select('id, nombre').in('id', ids);
      mapa = Object.fromEntries((sucs ?? []).map((x: any) => [x.id, x.nombre]));
    }
    const filas = (data ?? []).map((x: any) => ({
      sucursal: mapa[x.sucursal_id] ?? 'Sin sucursal asignada',
      ventas_brutas: Math.round(Number(x.bruto || 0)),
      devoluciones: Math.round(Number(x.devoluciones || 0)),
      ventas_netas: Math.round(Number(x.bruto || 0) - Number(x.devoluciones || 0)),
    }));
    filas.sort((a, b) => b.ventas_netas - a.ventas_netas);
    return { anio: y, moneda: 'CLP', sucursales: filas };
  }

  private async ventasPorArea(anio?: number) {
    const y = Number(anio) || new Date().getFullYear();
    const { data } = await this.db().from('vw_ventas_area').select('*').eq('anio', y);
    const filas = (data ?? []).map((x: any) => ({
      area: AREA[x.tipo_area] ?? x.tipo_area,
      ventas_brutas: Math.round(Number(x.bruto || 0)),
      devoluciones: Math.round(Number(x.devoluciones || 0)),
      ventas_netas: Math.round(Number(x.bruto || 0) - Number(x.devoluciones || 0)),
    }));
    filas.sort((a, b) => b.ventas_netas - a.ventas_netas);
    return { anio: y, moneda: 'CLP', areas: filas };
  }

  private async ventasDeHoy() {
    const n = new Date();
    const inicio = new Date(n.getFullYear(), n.getMonth(), n.getDate()).toISOString();
    const { data: sols } = await this.db().from('solicitudes')
      .select('id, codigo_rl, tipo_area, estado')
      .in('estado', ['despachado', 'devuelto']).gte('fecha_despacho', inicio).is('deleted_at', null);
    const ids = (sols ?? []).map((x: any) => x.id);
    const montos: Record<string, number> = {};
    if (ids.length) {
      const { data: lns } = await this.db().from('solicitud_lineas')
        .select('solicitud_id, cantidad_pickeada, precio_unitario_clp').in('solicitud_id', ids);
      for (const l of lns ?? []) {
        montos[l.solicitud_id] = (montos[l.solicitud_id] ?? 0) + Number(l.cantidad_pickeada) * Number(l.precio_unitario_clp);
      }
    }
    const items = (sols ?? []).map((x: any) => ({
      codigo_rl: x.codigo_rl, area: AREA[x.tipo_area] ?? x.tipo_area,
      estado: x.estado, monto: Math.round(montos[x.id] ?? 0),
    }));
    return {
      fecha: inicio.slice(0, 10), moneda: 'CLP',
      total_despachado: items.filter((i) => i.estado === 'despachado').reduce((a, b) => a + b.monto, 0),
      total_devuelto: items.filter((i) => i.estado === 'devuelto').reduce((a, b) => a + b.monto, 0),
      movimientos: items,
    };
  }

  private async consultarPrecio(busqueda: string) {
    const q = this.limpiar(busqueda);
    if (!q) return { error: 'Búsqueda vacía' };
    const { data } = await this.db().from('productos')
      .select('sku, nombre, codigo_barra, precio_venta_clp, costo_clp')
      .or(`sku.ilike.%${q}%,nombre.ilike.%${q}%,codigo_barra.ilike.%${q}%`)
      .is('deleted_at', null).limit(8);
    if (!data?.length) return { resultado: `No se encontraron productos para "${busqueda}".` };
    return {
      moneda: 'CLP',
      productos: data.map((p: any) => {
        const precio = Number(p.precio_venta_clp || 0);
        const costo = Number(p.costo_clp || 0);
        return {
          sku: p.sku, producto: p.nombre, codigo_barra: p.codigo_barra,
          precio_venta: Math.round(precio), costo: Math.round(costo),
          margen: Math.round(precio - costo),
          margen_porcentaje: precio > 0 ? Number((((precio - costo) / precio) * 100).toFixed(1)) : null,
        };
      }),
    };
  }

  /** Trazabilidad de las consultas al asistente — solo gerencia. */
  async auditoria(desde?: string, hasta?: string, usuarioId?: string, rol?: string) {
    let q = this.db().from('asistente_mensajes')
      .select('id, usuario_id, pregunta, respuesta, consultas, created_at')
      .order('created_at', { ascending: false }).limit(400);
    if (desde) q = q.gte('created_at', `${desde}T00:00:00`);
    if (hasta) q = q.lte('created_at', `${hasta}T23:59:59.999`);
    if (usuarioId) q = q.eq('usuario_id', usuarioId);
    const { data } = await q;

    const ids = [...new Set((data ?? []).map((r: any) => r.usuario_id).filter(Boolean))];
    let mapa: Record<string, any> = {};
    if (ids.length) {
      const { data: us } = await this.db().from('usuarios').select('id, nombre, email, rol').in('id', ids as string[]);
      mapa = Object.fromEntries((us ?? []).map((u: any) => [u.id, u]));
    }
    let filas = (data ?? []).map((r: any) => ({
      id: r.id, created_at: r.created_at, pregunta: r.pregunta, respuesta: r.respuesta,
      consultas: r.consultas ?? [],
      usuario: mapa[r.usuario_id]?.nombre ?? 'Sin identificar',
      email: mapa[r.usuario_id]?.email ?? null,
      rol: mapa[r.usuario_id]?.rol ?? null,
    }));
    if (rol) filas = filas.filter((f) => f.rol === rol);
    const usuarios = Object.values(mapa)
      .map((u: any) => ({ id: u.id, nombre: u.nombre, rol: u.rol }))
      .sort((a: any, b: any) => (a.nombre ?? '').localeCompare(b.nombre ?? ''));
    return { data: filas, usuarios, total: filas.length };
  }

  private async ejecutar(nombre: string, args: any, esGerente: boolean) {
    const soloGerente = ['ventas_resumen', 'ventas_por_sucursal', 'ventas_por_area', 'ventas_de_hoy', 'consultar_precio'];
    if (soloGerente.includes(nombre) && !esGerente) {
      return { error: 'No autorizado: la información de ventas es exclusiva del rol gerente.' };
    }
    switch (nombre) {
      case 'consultar_stock': return this.consultarStock(args?.busqueda ?? '');
      case 'consultar_rl':    return this.consultarRl(args?.codigo_rl ?? '');
      case 'listar_rls':      return this.listarRls(args?.estado, args?.limite);
      case 'buscar_serie':    return this.buscarSerie(args?.numero_serie ?? '');
      case 'ventas_resumen':      return this.ventasResumen(args?.anio);
      case 'ventas_por_sucursal': return this.ventasPorSucursal(args?.anio);
      case 'ventas_por_area':     return this.ventasPorArea(args?.anio);
      case 'ventas_de_hoy':       return this.ventasDeHoy();
      case 'consultar_precio':    return this.consultarPrecio(args?.busqueda ?? '');
      default: return { error: `Herramienta desconocida: ${nombre}` };
    }
  }

  // ---------------- Conversación ----------------
  private sistema(esGerente: boolean) {
    const hoy = new Date().toISOString().slice(0, 10);
    return [
      'Eres el asistente de Control Logístico K, un sistema de bodega y despachos.',
      `La fecha de hoy es ${hoy}.`,
      'Respondes SIEMPRE en español, de forma breve y directa, como un colega de bodega.',
      'Usa SIEMPRE las herramientas para obtener datos reales: nunca inventes stock, códigos de RL, series ni fechas.',
      'Si la herramienta no encuentra algo, dilo con claridad y sugiere cómo buscarlo mejor.',
      'Las RL son solicitudes de 15 dígitos; el prefijo indica el área: 140 venta directa, 180 agentes de región, 200 devoluciones, 220 aéreo urgente, 240 mantención.',
      'Cuando muestres varios resultados, usa una lista corta. No inventes columnas ni totales que no vengan de las herramientas.',
      'Solo puedes CONSULTAR información. No puedes crear, modificar ni despachar nada; si te lo piden, indica en qué pestaña del sistema hacerlo.',
      esGerente
        ? 'Este usuario es gerente: puede consultar ventas, devoluciones, precios, costos y márgenes de productos. Los montos son en pesos chilenos (CLP).'
        : 'Este usuario NO tiene acceso a información económica. Si pregunta por ventas, montos, precios o márgenes, responde con amabilidad que esa información es exclusiva del rol gerente, y ofrécele ayuda con stock, RL o series.',
    ].join(' ');
  }

  private async llamarLlm(mensajes: any[], apiKey: string, baseUrl: string, model: string, tools: any[]) {
    let res: Response;
    try {
      res = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({ model, messages: mensajes, tools, temperature: 0.2 }),
      });
    } catch {
      throw new ServiceUnavailableException('No se pudo contactar al servicio del asistente.');
    }
    if (!res.ok) {
      const detalle = await res.text().catch(() => '');
      throw new ServiceUnavailableException(`El asistente respondió con error (${res.status}). ${detalle.slice(0, 200)}`);
    }
    return res.json();
  }

  /** Historial propio del usuario, filtrable por rango de fechas. */
  async historial(usuarioId: string, desde?: string, hasta?: string, limite = 200) {
    let q = this.db().from('asistente_mensajes')
      .select('id, pregunta, respuesta, consultas, created_at')
      .eq('usuario_id', usuarioId)
      .order('created_at', { ascending: true })
      .limit(Math.min(Math.max(Number(limite) || 200, 1), 300));
    if (desde) q = q.gte('created_at', `${desde}T00:00:00`);
    if (hasta) q = q.lte('created_at', `${hasta}T23:59:59.999`);
    const { data } = await q;
    return { data: data ?? [] };
  }

  private async guardar(usuarioId: string, pregunta: string, respuesta: string, consultas: string[], modelo: string) {
    try {
      await this.db().from('asistente_mensajes').insert({
        usuario_id: usuarioId || null, pregunta, respuesta,
        consultas: [...new Set(consultas)], modelo,
      });
    } catch { /* el historial no debe romper la respuesta */ }
  }

  async preguntar(mensaje: string, historial: MensajeDto[] = [], usuarioId = '', rol = '') {
    const { baseUrl, apiKey, model } = this.cfg();
    if (!apiKey) {
      throw new BadRequestException('El asistente no está configurado: falta la variable LLM_API_KEY en el servidor.');
    }
    const esGerente = rol === 'administrador';
    const tools = esGerente ? [...TOOLS_BASE, ...TOOLS_VENTAS] : TOOLS_BASE;
    const mensajes: any[] = [{ role: 'system', content: this.sistema(esGerente) }];
    for (const h of (historial ?? []).slice(-6)) {
      mensajes.push({ role: h.rol === 'assistant' ? 'assistant' : 'user', content: h.texto });
    }
    mensajes.push({ role: 'user', content: mensaje });

    const usadas: string[] = [];
    for (let paso = 0; paso < 3; paso++) {
      const data: any = await this.llamarLlm(mensajes, apiKey, baseUrl, model, tools);
      const msg = data?.choices?.[0]?.message;
      if (!msg) throw new ServiceUnavailableException('Respuesta vacía del asistente.');
      mensajes.push(msg);
      const calls = msg.tool_calls ?? [];
      if (!calls.length) {
        const texto = msg.content ?? '';
        await this.guardar(usuarioId, mensaje, texto, usadas, model);
        return { respuesta: texto, consultas: usadas, modelo: model };
      }
      for (const tc of calls) {
        let args: any = {};
        try { args = JSON.parse(tc.function?.arguments || '{}'); } catch { args = {}; }
        const salida = await this.ejecutar(tc.function?.name, args, esGerente);
        usadas.push(tc.function?.name);
        mensajes.push({ role: 'tool', tool_call_id: tc.id, content: JSON.stringify(salida).slice(0, 6000) });
      }
    }
    return { respuesta: 'Consulté la información pero no logré cerrar la respuesta. ¿Puedes reformular la pregunta?', consultas: usadas, modelo: model };
  }
}
