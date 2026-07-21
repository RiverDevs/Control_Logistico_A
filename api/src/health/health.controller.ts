import { Controller, Get } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';

@Controller('health')
export class HealthController {
  constructor(private readonly supabase: SupabaseService) {}

  @Get()
  async check() {
    // Consulta real (sin head) para que, si falla, veamos el mensaje completo.
    const { data, error, count } = await this.supabase
      .admin()
      .from('productos')
      .select('id', { count: 'exact' })
      .limit(1);

    if (error) {
      return {
        status: 'ok',
        db: 'error',
        productos: 0,
        error: {
          message: error.message,
          code: error.code,
          details: error.details,
          hint: error.hint,
        },
        timestamp: new Date().toISOString(),
      };
    }

    return {
      status: 'ok',
      db: 'ok',
      productos: count ?? 0,
      muestra: data,
      timestamp: new Date().toISOString(),
    };
  }
}
