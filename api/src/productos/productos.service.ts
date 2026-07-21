import {
  Injectable, NotFoundException, BadRequestException,
} from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';
import { CreateProductoDto } from './dto/create-producto.dto';
import { UpdateProductoDto } from './dto/update-producto.dto';

interface ListParams {
  search?: string;
  categoria?: string;
  page: number;
  limit: number;
}

@Injectable()
export class ProductosService {
  constructor(private readonly supabase: SupabaseService) {}

  private db() {
    return this.supabase.admin();
  }

  async list(p: ListParams) {
    const page = p.page > 0 ? p.page : 1;
    const limit = p.limit > 0 && p.limit <= 500 ? p.limit : 20;
    const from = (page - 1) * limit;

    let query = this.db()
      .from('productos')
      .select('*, categoria:categorias(nombre)', { count: 'exact' })
      .is('deleted_at', null)
      .order('sku', { ascending: true })
      .range(from, from + limit - 1);

    if (p.categoria) query = query.eq('categoria_id', p.categoria);
    if (p.search) query = query.or(`sku.ilike.%${p.search}%,nombre.ilike.%${p.search}%`);

    const { data, count, error } = await query;
    if (error) throw new BadRequestException(error.message);

    // Enriquecer con stock actual, ubicación y último movimiento (kardex).
    const ids = (data ?? []).map((x) => x.id);
    const stock: Record<string, number> = {};
    const ubic: Record<string, string> = {};
    const ultimo: Record<string, any> = {};
    if (ids.length) {
      const { data: inv } = await this.db().from('inventario')
        .select('producto_id, cantidad, ubicacion_fisica').in('producto_id', ids);
      for (const r of inv ?? []) {
        stock[r.producto_id] = (stock[r.producto_id] ?? 0) + Number(r.cantidad);
        if (!ubic[r.producto_id] && r.ubicacion_fisica) ubic[r.producto_id] = r.ubicacion_fisica;
      }
      const { data: movs } = await this.db().from('movimientos_inventario')
        .select('producto_id, tipo, cantidad, created_at, solicitud:solicitudes(codigo_rl)')
        .in('producto_id', ids).order('created_at', { ascending: false });
      for (const m of movs ?? []) {
        if (!ultimo[m.producto_id]) {
          ultimo[m.producto_id] = {
            tipo: m.tipo, cantidad: m.cantidad, fecha: m.created_at,
            codigo_rl: (m.solicitud as any)?.codigo_rl ?? null,
          };
        }
      }
    }

    const serieCount: Record<string, number> = {};
    const serialIds = (data ?? []).filter((x) => x.requiere_serie).map((x) => x.id);
    if (serialIds.length) {
      const { data: us } = await this.db().from('vw_series_disponibles')
        .select('producto_id, disponibles').in('producto_id', serialIds);
      for (const u of us ?? []) serieCount[u.producto_id] = Number(u.disponibles);
    }

    const enriched = (data ?? []).map((x) => {
      const s = x.requiere_serie ? (serieCount[x.id] ?? 0) : (stock[x.id] ?? 0);
      const estado_stock = s <= x.stock_minimo ? 'critico' : s <= x.punto_reorden ? 'reponer' : 'ok';
      return {
        ...x,
        categoria_nombre: (x.categoria as any)?.nombre ?? null,
        stock_actual: s,
        series_disponibles: x.requiere_serie ? (serieCount[x.id] ?? 0) : null,
        ubicacion: ubic[x.id] ?? null,
        estado_stock,
        ultimo_movimiento: ultimo[x.id] ?? null,
      };
    });

    return { data: enriched, total: count ?? 0, page, limit };
  }

  async buscar(codigo: string) {
    const c = (codigo ?? '').trim();
    if (!c) throw new BadRequestException('Falta el código');
    const { data } = await this.db().from('productos')
      .select('id, sku, nombre, requiere_serie, codigo_barra, precio_venta_clp')
      .or(`codigo_barra.eq.${c},sku.eq.${c}`).is('deleted_at', null).limit(1).maybeSingle();
    if (!data) throw new NotFoundException(`Producto no encontrado: ${c}`);
    return data;
  }

  async findOne(id: string) {
    const { data, error } = await this.db()
      .from('productos')
      .select('*')
      .eq('id', id)
      .is('deleted_at', null)
      .single();
    if (error || !data) throw new NotFoundException(`Producto ${id} no encontrado`);
    return data;
  }

  async create(dto: CreateProductoDto) {
    const { data, error } = await this.db()
      .from('productos')
      .insert(dto)
      .select()
      .single();
    if (error) throw new BadRequestException(error.message);
    await this.audit('insert', data.id, null, data);
    return data;
  }

  async update(id: string, dto: UpdateProductoDto) {
    const antes = await this.findOne(id);
    const { data, error } = await this.db()
      .from('productos')
      .update({ ...dto, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();
    if (error) throw new BadRequestException(error.message);
    await this.audit('update', id, antes, data);
    return data;
  }

  /** Borrado lógico: pasa a la papelera (deleted_at) y queda en auditoría. */
  async softDelete(id: string) {
    const antes = await this.findOne(id);
    const { error } = await this.db()
      .from('productos')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', id);
    if (error) throw new BadRequestException(error.message);
    await this.audit('delete', id, antes, null);
    return { mensaje: 'Producto enviado a la papelera', id };
  }

  /** Recupera un producto desde la papelera. */
  async restore(id: string) {
    const { data, error } = await this.db()
      .from('productos')
      .update({ deleted_at: null })
      .eq('id', id)
      .select()
      .single();
    if (error || !data) throw new NotFoundException(`Producto ${id} no encontrado en papelera`);
    await this.audit('update', id, null, data);
    return { mensaje: 'Producto restaurado', producto: data };
  }

  private async audit(
    accion: 'insert' | 'update' | 'delete',
    registro_id: string,
    antes: unknown,
    despues: unknown,
  ) {
    await this.db().from('auditoria').insert({
      tabla: 'productos',
      registro_id,
      accion,
      valores_anteriores: antes,
      valores_nuevos: despues,
    });
  }
}
