# Control Logístico K — Guía de despliegue (GitHub → Render → Vercel)

Esta guía deja el sistema **online con un dominio de prueba**. Arquitectura:

- **Base de datos + Auth:** Supabase (ya está en la nube; no se despliega nada nuevo).
- **API (NestJS):** se despliega en **Render** (plan Free, sin tarjeta; necesita un servidor que corra siempre).
- **Front (Next.js):** se despliega en **Vercel** (te da un dominio `*.vercel.app` de prueba gratis).

> Vercel es serverless y no es ideal para la API NestJS; por eso la API va a Render. El front sí va a Vercel.
> El plan **Free** de Render duerme el servicio tras ~15 min sin tráfico y tarda ~1 min en despertar en la primera visita; para una demo es aceptable. (Railway funciona igual, pero su prueba es de pago tras ~30 días.)

## Requisitos (crea las cuentas, son gratis)
- Cuenta de **GitHub** (https://github.com)
- Cuenta de **Render** (https://render.com) — puedes entrar con GitHub, no pide tarjeta
- Cuenta de **Vercel** (https://vercel.com) — puedes entrar con GitHub
- Tu proyecto de **Supabase** con las migraciones ya aplicadas (lo tienes)

Ten a mano tus 3 claves de Supabase (Project Settings → API): `Project URL`, `anon/publishable key`, `service_role key`.

---

## Paso 0 · Preparar el repo (una vez)
1. Confirma que existe el archivo `.gitignore` en la raíz (ya lo creamos). Debe ignorar `node_modules`, `.env`, `.next`, `dist` y `_scratch`.
2. **Muy importante:** tus archivos `api/.env` y `web/.env.local` **NO deben subirse** (tienen claves secretas). El `.gitignore` ya los excluye. Verifica que estén en gris/ignorados en VS Code.

## Paso 1 · Subir a GitHub
En una terminal, dentro de la carpeta del proyecto:
```bash
cd C:\Users\riveraespinoza\Documents\Claude\Projects\Control_Logistico_K
git init
git add .
git commit -m "Control Logístico K — primera versión"
```
Crea un repositorio **vacío** en GitHub (botón "New repository", sin README). Copia la URL que te da y:
```bash
git branch -M main
git remote add origin https://github.com/TU-USUARIO/control-logistico-k.git
git push -u origin main
```
Refresca GitHub: debes ver las carpetas `api/`, `web/`, `db/`, `docs/`. (Sin `node_modules` ni `.env`.)

## Paso 2 · Desplegar la API (Render)
1. En Render: **New → Web Service** → conecta tu repo de GitHub.
2. Como el repo tiene dos apps, configura el servicio para que use solo la API:
   - **Root Directory:** `api`
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm run start:prod`
   - **Instance Type:** `Free`
3. **Environment (variables):** agrega:
   | Variable | Valor |
   |---|---|
   | `SUPABASE_URL` | tu Project URL |
   | `SUPABASE_ANON_KEY` | tu anon/publishable key |
   | `SUPABASE_SERVICE_ROLE_KEY` | tu service_role key (secreta) |
   | `CORS_ORIGIN` | lo dejas provisorio; lo ajustas en el Paso 4 |
   > No pongas `PORT`: Render lo asigna solo y la app lo toma automáticamente.
4. **Create Web Service.** Render construye y despliega, y te da la URL pública, algo como `https://control-logistico-k.onrender.com`.
5. Prueba: abre `https://TU-API.onrender.com/api/health` → debe responder `{"status":"ok","db":"ok","productos":200}`. La primera carga puede tardar ~1 min si el servicio estaba dormido. **Anota esta URL de la API.**

## Paso 3 · Desplegar el front (Vercel)
1. En Vercel: **Add New → Project** → importa tu repo de GitHub.
2. En la configuración de importación:
   - **Root Directory:** `web`
   - Framework: **Next.js** (se detecta solo)
3. **Environment Variables:** agrega:
   | Variable | Valor |
   |---|---|
   | `NEXT_PUBLIC_API_URL` | `https://TU-API.onrender.com/api` (la del Paso 2, **con `/api` al final**) |
4. **Deploy.** Al terminar, Vercel te da tu **dominio de prueba**: `https://control-logistico-k.vercel.app` (o similar). **Anótalo.**

## Paso 4 · Conectar CORS (API ↔ front)
La API debe permitir el dominio de Vercel:
1. Vuelve a Render → tu servicio → **Environment** → edita **`CORS_ORIGIN`** con tu dominio de Vercel exacto, por ejemplo:
   ```
   CORS_ORIGIN=https://control-logistico-k.vercel.app
   ```
   (sin `/` al final)
2. Render redepliega solo. Listo.

## Paso 5 · Usuarios
Los usuarios viven en Supabase Auth (ya los tienes de la demo local, sirven en producción). Para crear nuevos, entra como gerente a **Usuarios → + Nuevo usuario** (la app genera la clave). O corre una vez el seed:
```bash
cd api
npm run seed:users   # necesita las claves en un .env local
```

## ✅ Checklist final
- [ ] `https://TU-API.onrender.com/api/health` responde `db: ok`.
- [ ] Abres el dominio de Vercel y puedes **hacer login**.
- [ ] Navegas Dashboard / Solicitudes / Pickeo / Inventario sin errores de CORS (F12 → Console).
- [ ] `CORS_ORIGIN` en Railway = dominio exacto de Vercel.

## Notas
- Cada `git push` a `main` **redepliega solo** front y API (CI/CD automático).
- Cambiar el dominio: en Vercel puedes conectar un dominio propio más adelante (Settings → Domains).
- **Despertar la API:** en el plan Free, si nadie la usa por ~15 min se duerme y la primera visita tarda ~1 min. Para una demo con público, ábrela unos minutos antes. (Opcional: un ping periódico al `/api/health` la mantiene despierta.)
- Alternativa a Render: **Railway** (railway.app) funciona igual — Root `api`, Build `npm install && npm run build`, Start `npm run start:prod`, mismas variables. Su prueba es de pago tras ~30 días.
