# Plan Maestro por Fases — icibici

> **Stack oficial:** Next.js (App Router, TypeScript) + Tailwind CSS + shadcn/ui + Lucide icons, desplegado en **Vercel**, con **Supabase 100% nativo** (`@supabase/ssr`, Supabase Auth, PostgreSQL con RLS, Storage y migraciones SQL en `supabase/migrations/`), **Resend** para correos transaccionales y **Mercado Pago (Split directo)** para pagos en CLP.

---

## Decisiones de arquitectura y negocio cerradas

1. **Visibilidad de precios (`P2` + `P5` fusionados):** Al buscar en el Home (`servicio`, `comuna`, `tipo de bicicleta`), el ciclista ve de inmediato los talleres compatibles con **tarifa fija (IVA incluido)** y **próxima hora disponible**, sin muro de registro previo.
2. **Confirmación y pagos:** Confirmación instantánea según cupos configurados por el taller (`T6`) + **Mercado Pago Split directo** (pago simulado hasta Fase 5). El **código QR en `T9`** certifica la entrega segura de la bicicleta, habilita la evaluación verificada (5 dimensiones, escala `1 a 5`) y actualiza el historial y estado de componentes (*Bien*, *Revisar pronto*, *Cambiar ahora*).
3. **Autenticación y datos:** Supabase Auth + PostgreSQL con Row Level Security (`ciclista`, `taller`, `admin`) y migraciones SQL versionadas en `supabase/migrations/`.
4. **Identidad visual y copy:** Paleta **Ocean Blue Serenity** (`#03045E` → `#CAF0F8`), estilo híbrido luminoso + contraste (`#03045E`), tipografías `Plus Jakarta Sans` + `DM Sans`, y tono cercano, claro y profesional en español neutro para Chile.

---

## Roadmap de 5 fases

### Fase 1 — Setup y Landing Page (completada + pulido visual y motion)
- Inicializar proyecto Next.js (App Router + TypeScript + Tailwind CSS) y utilidades base estilo shadcn/ui (`src/components/ui/`, `lucide-react`).
- Configurar design system **Ocean Blue Serenity** en `src/app/globals.css`, tipografías (`Plus Jakarta Sans` y `DM Sans`) y metadata SEO en `src/app/layout.tsx`.
- Integrar fotografías editoriales reales (`public/images/ima_hero.jpg` en Hero full-screen, tarjetas de evaluación `eval-*.jpg` y fotos de ciclistas) y logo oficial `public/logo_icibici.png` en `Navbar` y `Footer`.
- Integrar microinteracciones GPU-only con `motion/react` (`src/components/motion/`: `MaskedReveal`, `CurtainMedia`, `SpotlightCard` / `PhotoRevealCard`, `ParallaxMedia`, `MagneticButton` estático con *text-slide* interno y `<MotionConfig reducedMotion="user">`).
- Definir catálogo centralizado en `src/lib/catalog.ts` (6 tipos de bicicleta, 10 servicios en 5 categorías, 6 comunas iniciales, 5 dimensiones de evaluación y talleres de ejemplo para vista previa).
- Construir Landing Page completa (`/`) y vistas base para `/buscar`, `/ingresar`, `/registro`, `/para-talleres` y `/terminos`.

### Fase 2 — Supabase, Autenticación y Cuenta del Ciclista (completada)
- Conectar `@supabase/ssr` (clientes server/browser y middleware de sesión).
- Crear esquema SQL inicial en `supabase/migrations/`: perfiles, roles (`ciclista`, `taller`, `admin`), bicicletas (con `tipo` obligatorio), pautas de componentes y buckets de Storage.
- Implementar registro corto (`R1`/`P3`), ingreso (`R4`), recuperación de contraseña (`Q5`) y verificación de correo sin bloquear la reserva en curso (`M6`).
- Construir inicio autenticado (`R5` + `Q10`) y **Mi perfil en 4 pestañas** (`C6` + `PF1–PF5`): *Mis reservas*, *Mis bicicletas* (modal en misma página `Q14` y *Archivar* `M5`), *Historial* y *Mis datos* (con canal de aviso preferido).

### Fase 3 — Buscador Técnico y Flujo Completo de Reserva (completada)
- Conectar `/buscar` a Supabase con filtro técnico real (`A2`: servicio + comuna + tipo de bici + frenos + transmisión, soportando *"No sé"*).
- Implementar flujo completo de reserva: selección de fecha/hora según cupos (`P6`), datos de bicicleta/contacto o sesión (`P4`/`P7`), checkout simulado (`P8`) y confirmación (`P9`).
- Implementar gestión de reserva para **invitado mediante token seguro** (`Q8`), reagendamiento único sin costo hasta 24 h antes y cancelación según política vigente.

### Fase 4 — Portal de Talleres, Cierre con QR y Aprobación Admin (completada)
- Construir flujo de inscripción del taller (`T1–T5`): datos y foto, catálogo 1:1 de servicios con precio fijo IVA incluido y plazo de entrega estimado, compatibilidad técnica (`T4`) y revisión.
- Construir panel operativo del taller (`T6–T9`): configuración de horarios/cupos diarios y bloqueos (`T6`), bandeja de reservas confirmadas con recepción de bici y *no-show* (`T7`), cierre de servicio con pauta de 3 estados + generación de QR (`T8`), y confirmación de retiro por escaneo o código (`T9`).
- Implementar calificación verificada en 5 dimensiones tras retiro QR y backoffice mínimo `/admin/talleres` para aprobar o rechazar talleres.

### Fase 4.5 — Panel Superadmin, Cupones y Auditoría (completada)
- Construir centro de control unificado `/admin` con barra lateral propia (*Resumen KPIs*, *Talleres*, *Clientes y equipo*, *Reservas globales*, *Cupones*, *Reseñas*, *Auditoría*), redirigiendo `/admin/talleres` hacia `/admin?tab=talleres`.
- Talleres: aprobación/rechazo/suspensión/reactivación, comisión % editable por taller y toggle **Taller destacado** en `/buscar`.
- Clientes y equipo: baja lógica reversible (suspensión con motivo bloqueando acceso y nuevas reservas), vista de bicicletas/reservas y promoción/cambio de roles (`cyclist`, `workshop`, `admin`).
- Reservas globales y moderación de reseñas: cancelación con reembolso 100%, resolución forzada de disputas y ocultación/restauración de reseñas con recálculo automático del promedio del taller.
- Cupones de descuento (globales o por taller, porcentaje o monto fijo CLP, vigencia y tope de usos) integrados al checkout en `/reservar/[slug]` y registro automático de auditoría (`admin_audit_logs`).

### Fase 5 — Pagos Reales, Notificaciones y Despliegue Productivo (en curso)
- [x] Configurar **Resend** (`src/lib/email/resend.ts` y `templates.ts`) conectado a reserva confirmada, bici lista con QR (`T8`), retiro + invitación a calificar (`T9`), cancelaciones y decisión de taller (actualmente en modo prueba con `onboarding@resend.dev` + `RESEND_OVERRIDE_TO`).
- [ ] Configurar dominio propio verificado en **Resend** y remover `RESEND_OVERRIDE_TO` para envíos directos a clientes/talleres reales.
- [ ] Integrar **Mercado Pago Split directo** (vinculación OAuth de talleres, creación de preferencias con `marketplace_fee`, webhooks idempotentes y manejo de reembolsos).
- [ ] Conectar **WhatsApp Business API** para notificaciones críticas.
- [ ] Configurar tareas programadas (recordatorios, vencimiento de pagos pendientes) y verificar despliegue productivo completo en **Vercel** + Supabase Cloud (`dmttbjuytykykzruljpe`).
