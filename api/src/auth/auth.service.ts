import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';

@Injectable()
export class AuthService {
  constructor(private readonly supabase: SupabaseService) {}

  async login(email: string, password: string) {
    const { data, error } = await this.supabase
      .anon()
      .auth.signInWithPassword({ email, password });

    if (error || !data?.session) {
      throw new UnauthorizedException('Credenciales invalidas');
    }

    const { data: perfil } = await this.supabase
      .admin()
      .from('usuarios')
      .select('id, nombre, email, rol, activo')
      .eq('id', data.user.id)
      .single();

    return {
      access_token: data.session.access_token,
      token_type: 'bearer',
      expires_at: data.session.expires_at,
      usuario: {
        id: data.user.id,
        email: data.user.email,
        nombre: perfil?.nombre ?? null,
        rol: perfil?.rol ?? null,
        activo: perfil?.activo ?? null,
      },
    };
  }
  /** Cambia la contraseña del propio usuario: valida la actual y actualiza la nueva. */
  async cambiarPassword(userId: string, actual: string, nueva: string) {
    if (actual === nueva) {
      throw new BadRequestException('La nueva contraseña debe ser distinta de la actual.');
    }
    const { data: perfil } = await this.supabase
      .admin()
      .from('usuarios')
      .select('email')
      .eq('id', userId)
      .single();
    const email = perfil?.email;
    if (!email) throw new BadRequestException('No se pudo identificar tu cuenta.');

    // 1) Verificar la contraseña actual
    const { error: errLogin } = await this.supabase
      .anon()
      .auth.signInWithPassword({ email, password: actual });
    if (errLogin) throw new UnauthorizedException('La contraseña actual no es correcta.');

    // 2) Actualizar a la nueva
    const { error: errUpd } = await this.supabase
      .admin()
      .auth.admin.updateUserById(userId, { password: nueva });
    if (errUpd) throw new BadRequestException(errUpd.message);

    // 3) Auditar (nunca se registra la contraseña)
    await this.supabase.admin().from('auditoria').insert({
      tabla: 'usuarios', registro_id: userId, accion: 'update',
      usuario_id: userId, valores_anteriores: null, valores_nuevos: { cambio: 'contraseña' },
    });

    return { mensaje: 'Contraseña actualizada correctamente' };
  }
}
