import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';

/**
 * Valida el JWT de Supabase que llega en Authorization: Bearer <token>,
 * carga el perfil (rol) desde la tabla `usuarios` y lo deja en req.user.
 */
@Injectable()
export class SupabaseAuthGuard implements CanActivate {
  constructor(private readonly supabase: SupabaseService) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest();
    const header: string | undefined = req.headers['authorization'];
    const token = header?.startsWith('Bearer ') ? header.slice(7) : undefined;
    if (!token) throw new UnauthorizedException('Falta el token de autenticacion');

    const { data, error } = await this.supabase.admin().auth.getUser(token);
    if (error || !data?.user) {
      throw new UnauthorizedException('Token invalido o expirado');
    }

    const { data: perfil } = await this.supabase
      .admin()
      .from('usuarios')
      .select('id, nombre, email, rol, activo')
      .eq('id', data.user.id)
      .single();

    req.user = {
      id: data.user.id,
      email: data.user.email,
      nombre: perfil?.nombre,
      rol: perfil?.rol,
      activo: perfil?.activo,
    };
    req.accessToken = token;
    return true;
  }
}
