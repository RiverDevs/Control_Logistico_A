# Control Logístico K — Alcance de la demo (y qué queda para Fase 2)

Documento para responder proactivamente en la reunión: qué **ya está**, qué está **parcial** y qué se propone para una **Fase 2** si se aprueba.

## Lo que la demo ya cubre ✅

- **Ciclo completo de la RL** por área (prefijo 140/180/200/220/240): crear con productos → activar → picking → inspección → despacho / devolución.
- **Roles reales** (gerente, jefe, ayudante, bodeguero) con permisos por acción y pantallas propias.
- **Picking contra lo solicitado**: el bodeguero ve qué buscar, cuánto, **dónde (ubicación)** y **qué serie**; el sistema descuenta de lo pendiente y no deja exceder lo pedido.
- **Series a nivel de stock**: cada unidad seriada existe en el inventario con su número de serie; se elige del stock disponible al crear la RL.
- **Trazabilidad de series**: buscador que dice en qué estado y en qué RL está cada serie.
- **Serie duplicada**: rechazada **dentro de cada producto** (dos productos distintos sí pueden repetir la misma serie — manda el código de barra).
- **Bultos del envío**: el bodeguero registra las cajas/palets con **peso y medidas (L×A×A)**, puede armar varios por RL, y viajan adjuntos a la solicitud para el transportista.
- **Recepción de importación**: el jefe/asistente ingresa al inventario lo que llega del proveedor — cantidad, o los **números de serie** si el producto es seriado — sumando el stock, creando las unidades y registrando el movimiento en el kardex.
- **Inventario**: stock por producto, semáforo (Crítico/Reponer/OK), ubicación, series disponibles y **último movimiento** (kardex).
- **Devolución**: reingresa el producto al stock (lógica inversa) y libera la serie.
- **Auditoría**: bitácora legible de quién/qué/cuándo (con antes/después), filtrable. No se puede corregir sin dejar registro.
- **Papelera**: recuperar registros eliminados.
- **Gestión de usuarios**: crear (clave automática), cambiar rol, activar/desactivar.
- **Dashboard gerencial**: KPIs, ventas por mes/sucursal/área, proyección, y detalle del día con drill a cada RL.
- **Exportar a Excel** en Inventario, Control de envíos y Auditoría.
- **Escaneo real**: el campo de escaneo funciona con un lector físico o una app de celular en modo teclado (HID).

## Parcial / con matices ⚠️

- **Despacho parcial**: se puede cerrar con menos de lo pedido y queda el pendiente visible, pero no genera un "backorder" automático del resto.
- **Sin stock**: el inventario nunca queda negativo (se topa en 0). En su proceso, la RL se activa solo si el producto está o llega ese día, así que el faltante es poco probable; se puede agregar un bloqueo explícito.
- **Producto en reparación (mantención)**: sale del stock al despacharse a mantención, pero no hay un estado "en reparación" que lo reserve/retorne automáticamente.
- **Reportes por rango de fechas**: el dashboard usa períodos fijos; falta un reporte con selector de fechas libre.

## Propuesto para Fase 2 🚧

- **Órdenes de compra en la recepción**: la recepción de importación ya existe (suma stock y crea series). Falta **atarla a una orden de compra**: recepción parcial contra la OC, recepción sin OC de urgencia, y conversión de unidades vs cajas.
- **Ajustes de inventario**: conteo físico, ajuste +/- con autorización de un segundo usuario y reversa auditada.
- **Doble control (segregación de funciones)**: que el mismo usuario no pueda pickear y autorizar el despacho de la misma RL.
- **Atomicidad transaccional del despacho**: envolver el despacho en una transacción de base (RPC) para que quede "todo o nada" ante una caída.
- **Reconciliación con SAP**: importar catálogo/stock y mapear formatos de código de barras distintos.
- **Login de usuario desactivado**: bloquear el ingreso de una cuenta inactiva a nivel de sesión.

## Los 5 que suelen preguntar — respuesta corta

1. **¿Despacho algo que no hay?** → No queda stock negativo (se topa en 0). Bloqueo explícito: rápido de agregar.
2. **¿Quién autorizó eso?** → Auditoría con usuario, fecha y hora, y antes/después. ✅
3. **¿Dónde está esa serie ahora?** → Buscador de series: estado y RL asociada. ✅
4. **¿Y si se cae a mitad del despacho?** → Hoy son pasos separados; la atomicidad transaccional queda propuesta para Fase 2.
5. **¿Puedo exportar a Excel?** → Sí, en Inventario, Control de envíos y Auditoría. ✅
