# Control Logístico

**Capa de operación e inteligencia logística sobre SAP.** No reemplaza el ERP: lo complementa con lo que a SAP le cuesta — pistoleo ágil en bodega, trazabilidad de series, control del ciclo de despacho y analítica gerencial, con un asistente en lenguaje natural que respeta los permisos de cada rol.

![Next.js](https://img.shields.io/badge/Next.js-14-000000?logo=nextdotjs&logoColor=white)
![NestJS](https://img.shields.io/badge/NestJS-10-E0234E?logo=nestjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20Auth-3ECF8E?logo=supabase&logoColor=white)
![LLM](https://img.shields.io/badge/LLM-tool%20calling-8A2BE2)

---

## Demo en vivo

| | |
|---|---|
| **Aplicación** | https://control-logistico-k.vercel.app |
| **API (health)** | https://control-logistico-k.onrender.com/api/health |

**Credenciales de prueba** (cada rol ve una aplicación distinta):

| Rol | Usuario | Qué puede hacer |
|---|---|---|
| Gerente | `gerente.logistica@empresademo.cl` | Todo + dashboard, ventas, precios y auditorías |
| Jefe de bodega | `jefe.bodega@empresademo.cl` | Solicitudes, recepción, reservas, despachos |
| Ayudante | `ayudante.bodega@empresademo.cl` | Igual que el jefe, sin gestión de usuarios |
| Bodeguero | `bodeguero.uno@empresademo.cl` | Solo su cola de picking |

> Contraseña: `<completar>` · La API corre en plan gratuito y se duerme tras 15 min sin uso: la primera carga puede tardar ~1 minuto.

---

## El problema

En una distribuidora de equipos industriales, el ERP registra la venta pero no acompaña la operación de bodega. El resultado típico: planillas Excel paralelas, series anotadas a mano, despachos sin trazabilidad y un gerente que no sabe qué salió hoy hasta que alguien consolida el mes.

Este sistema cubre ese hueco con el ciclo real de una solicitud (RL):

```
Ventas crea la RL  →  Jefe la activa  →  Bodeguero pickea contra lo pedido
                                              ↓
   Dashboard  ←  Despacho / Devolución  ←  Jefe inspecciona y arma bultos
```

Cada paso queda con responsable, fecha y hora. Nada se mueve sin dejar rastro.

---

## Funcionalidades

**Operación de bodega**
- Picking contra lo solicitado: el bodeguero ve qué buscar, cuánto, **dónde** (ubicación) y **qué serie exacta**. El sistema rechaza una serie distinta a la pedida.
- Lectura de código de barras **con la cámara del teléfono** (además de lector físico HID).
- Registro de bultos con peso y medidas, o marca de "máquina con envío directo en camión".
- Recepción de importaciones con alta de series al inventario.

**Trazabilidad**
- Series únicas **por producto** (no globales): dos productos distintos pueden repetir el mismo número, porque lo que identifica es el código de barra.
- Kardex de movimientos: ingreso, despacho y devolución con saldo.
- Reserva de una serie para una sucursal y vendedora, con fecha límite y asignación posterior a la RL.
- Auditoría legible de cada acción, con antes/después. Papelera con recuperación.

**Gerencia**
- Dashboard con ventas mensuales, proyección estacional, y cortes por sucursal y por área.
- Las operaciones alimentan el dashboard: cada despacho suma y cada devolución resta.
- Exportación a Excel en inventario, control de envíos y auditorías.

---

## Asistente con IA

Una pestaña de chat donde se pregunta en lenguaje natural: *"¿qué RL están en picking?"*, *"¿dónde está la serie SN-ANV-BO-001-0028?"*, *"¿cuánto stock hay del producto 7800000001518?"*.

No es un chat genérico sobre documentos: el modelo dispone de **herramientas que consultan la base de datos real** mediante *tool calling*, y la respuesta indica qué fuente consultó.

**El control de acceso es la parte interesante.** Las herramientas económicas (ventas, márgenes, precios) solo se le **ofrecen al modelo** si quien pregunta es gerente, y además **se valida el rol al ejecutarlas** en el servidor. Aunque el modelo intentara invocarlas para un bodeguero, el backend las rechaza: la restricción es real, no una instrucción en el prompt.

| | Bodega | Gerente |
|---|---|---|
| Stock, RL, series | ✅ | ✅ |
| Ventas, devoluciones, márgenes, precios | ❌ | ✅ |

Cada consulta queda registrada con usuario, rol y herramientas usadas, en una auditoría separada y filtrable — trazabilidad de la IA, no solo de la operación.

**Portabilidad:** se implementó contra una API compatible con OpenAI usando modelos abiertos. En la demo corre en la nube; migrarlo a un servidor propio con GPU es cambiar tres variables de entorno, sin tocar código.

```
LLM_BASE_URL=https://api.groq.com/openai/v1   →   http://servidor-gpu:11434/v1
LLM_MODEL=llama-3.3-70b-versatile             →   llama3.3
```

---

## Arquitectura

```
┌──────────────┐        ┌──────────────┐        ┌──────────────────┐
│   Next.js    │  HTTP  │   NestJS     │        │    Supabase      │
│  App Router  │───────▶│  API + RBAC  │───────▶│ Postgres + Auth  │
│   (Vercel)   │  JWT   │   (Render)   │        │  RLS · vistas    │
└──────────────┘        └──────┬───────┘        └──────────────────┘
                               │
                               ▼
                        ┌──────────────┐
                        │  LLM (API    │  tool calling
                        │ compatible)  │  solo lectura
                        └──────────────┘
```

| Capa | Tecnología | Por qué |
|---|---|---|
| Front | Next.js 14 (App Router, TS) | SSR/CSR según pantalla; responsive para tablets de bodega |
| API | NestJS 10 | Guards e inyección de dependencias hacen natural el RBAC por endpoint |
| Datos | Supabase (Postgres) | Auth + Postgres gestionado; vistas SQL para agregación |
| Auth | Supabase Auth (JWT) | El guard valida el token y carga el perfil con su rol |
| IA | API compatible con OpenAI | Permite cambiar de proveedor o autohospedar sin refactorizar |

**Autorización en dos niveles:** un `SupabaseAuthGuard` valida el JWT y carga el rol desde la base; un `RolesGuard` con decorador `@Roles()` restringe cada endpoint. El front oculta lo que no corresponde, pero **la decisión siempre la toma el servidor**.

---

## Decisiones técnicas que vale la pena mirar

- **Series únicas por producto, no globales.** Modelar la unicidad correctamente evitó rechazar series legítimas de proveedores distintos. Índice único compuesto `(producto_id, numero_serie)`.
- **El picking valida contra lo solicitado.** Escanear una serie distinta a la pedida se rechaza con un mensaje explícito. Un error de bodega detectado en la operación, no en la contabilidad del mes siguiente.
- **Bultos obligatorios, salvo movimiento interno.** Devoluciones y mantención se mueven dentro de la bodega y no requieren embalaje; el resto sí. La regla vive en el backend, no en la interfaz.
- **Ventas brutas y netas sobre la misma base.** Los cortes por sucursal y por área reconcilian entre sí y con el total, con las devoluciones tratadas como contra-venta.
- **Auditoría explícita.** Cada acción registra usuario, momento y valores antes/después.

---

## Levantarlo localmente

```bash
# 1. Base de datos — en el SQL Editor de Supabase, en orden:
#    db/schema.sql → db/grants.sql → db/seed.sql → db/migrations/*.sql (numeradas)
#    Ventas: importar db/data/ventas_diarias.csv y ejecutar db/import_ventas.sql

# 2. API
cd api
cp .env.example .env          # completar claves de Supabase y del LLM
npm install
npm run seed:users            # requiere SEED_PASSWORD en el .env
npm run start:dev             # http://localhost:3000

# 3. Front
cd web
npm install
npm run dev                   # http://localhost:3001
```

---

## Estructura

```
├── api/          NestJS — auth, productos, solicitudes, reservas, recepción,
│                 dashboard, asistente, auditoría, usuarios
├── web/          Next.js — login + panel por rol
├── db/
│   ├── schema.sql, seed.sql, grants.sql
│   ├── migrations/           Cambios incrementales, numerados
│   └── data/                 Catálogo y ventas (CSV)
├── scripts/      Python — generación reproducible del seed y reportes
├── docs/         Arquitectura, despliegue y alcance funcional
└── prototype/    Prototipo visual inicial (HTML autocontenido)
```

---

## Sobre los datos

**La marca "AIRNOVA", el catálogo, las sucursales, los usuarios y las cifras de venta son ficticios**, creados para esta demostración. El sistema modela un caso real de distribución industrial, pero ningún dato corresponde a una empresa existente.
