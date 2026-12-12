# Plan Maestro por Fases — icibici

> **Stack oficial:** Next.js `16.5.1` (App Router, TypeScript) + Tailwind CSS v4 + shadcn/ui + Lucide icons, desplegado en **Vercel**, con **Supabase 100% nativo** (`@supabase/ssr`, `@supabase/supabase-js`, Supabase Auth, PostgreSQL con RLS, Storage y migraciones SQL en `supabase/migrations/`), **Resend** (+ capa **WhatsApp Business Cloud API** preparada en modo inactivo) para notificaciones y **Mercado Pago (Split directo)** para pagos en CLP.

---

## Decisiones de arquitectura y negocio cerradas

1. **Visibilidad de precios (`P2` + `P5` fusionados):** Al buscar desde el Hero (`servicio`, `tipo de bicicleta` y `región, comuna o barrio` en campo de texto libre conectado a `/buscar`), el ciclista ve de inmediato los talleres compatibles con **tarifa fija (IVA incluido)** y **próxima hora disponible**, sin muro de registro previo.
2. **Confirmación y pagos:** Confirmación instantánea según cupos configurados por el taller (`T6`) + **Mercado Pago Split directo** (`marketplace_fee` con retención temporal de cupo de 30 min en `pending_payment` y confirmación vía webhook idempotente), con **fallback automático** a modo confirmado sin cobro en tarjeta cuando faltan credenciales de MP o el taller aún no vincula su cuenta. El **código QR en `T9`** certifica la entrega segura de la bicicleta, habilita la evaluación verificada (5 dimensiones, escala `1 a 5`) y actualiza el historial y estado de componentes (*Bien*, *Revisar pronto*, *Cambiar ahora*).
3. **Autenticación y datos:** Supabase Auth + PostgreSQL con Row Level Security (`cyclist`, `workshop`, `admin`), esquema `private` para credenciales sensibles y migraciones SQL versionadas en `supabase/migrations/`.
4. **Identidad visual y copy:** Paleta **Ocean Blue Serenity** (`#023E8A`, `#0077B6`, `#CAF0F8`, `#F7FBFE`), estilo híbrido luminoso + contraste (`#023E8A`), tipografías `Plus Jakarta Sans` + `DM Sans`, y tono cercano, directo y chileno (*"Agendar tu bici nunca fue tan ICI / Agenda al tiro. Así de ici."*).

---

## Roadmap de 5 fases

### Fase 1 — Setup, Landing Ciclistas y Landing Talleres (completada + pulido visual y copy final)
- Inicializar proyecto Next.js (App Router + TypeScript + Tailwind CSS v4) y utilidades base estilo shadcn/ui (`src/components/ui/`, `lucide-react`).
- Configurar design system **Ocean Blue Serenity** en `src/app/globals.css`, tipografías (`Plus Jakarta Sans` y `DM Sans`) y metadata SEO en `src/app/layout.tsx`.
- Integrar fotografías editoriales reales en `public/images/` y logo oficial `public/logo_icibici.png` en `Navbar` y `Footer`.
- Integrar microinteracciones GPU-only con `motion/react` (`src/components/motion/`: `MaskedReveal`, `CurtainMedia`, `SpotlightCard` / `PhotoRevealCard`, `ParallaxMedia`, `MagneticButton` estático con *text-slide* interno y `<MotionConfig reducedMotion="user">`).
- Definir catálogo centralizado en `src/lib/catalog.ts` (6 tipos de bicicleta, 10 servicios en 5 categorías, 6 comunas iniciales, 5 dimensiones de evaluación y normalizadores `normalizeLocationText` / `resolveCommuneSlug`).
- Construir Landing Page principal (`/`) manteniendo prerenderizado estático (`○ /`):
  - **Hero:** carrusel automático de 3 fotos con *crossfade* cada 5 s e inicio aleatorio sin flash de hidratación (`HeroBackgroundCarousel.tsx`), buscador reordenado (`Servicio` → `Tipo de bicicleta` → `Región, comuna o barrio`) y cápsula centrada `Ingresar / Crear cuenta` en `bg-black/50`.
  - **4 pasos. Así de ICI:** 4 tarjetas independientes en fila sobre fondo blanco (`HowItWorksSection.tsx`) + réplica alternativa estilo `referencia.png` debajo para comparación visual (`HowItWorksAltSection.tsx`), ambas con el bloque de respaldo *"¿Me pueden cobrar algo que no reservé?"*.
  - **Lo que icibici hace por ti (y por tu bici):** grilla Bento de 5 bloques (`BenefitsBentoSection.tsx`).
  - **Talleres destacados:** 4 talleres reales destacados con tarifas desde y enlace directo a reserva (`FeaturedWorkshopsSection.tsx`).
  - **Preguntas frecuentes (7 ítems):** acordeón actualizado (`FaqSection.tsx`) + CTA final *"¿Tu bici está pidiendo taller? Agéndala al tiro."* (`FinalCtaSection.tsx`).
  - **Secciones preservadas ocultas en `src/app/page.tsx`:** `ServicesCatalogSection` y `VerifiedRatingsSection` comentadas sin borrar su código para reactivarlas si se requieren.
- Construir landing editorial completa a ancho completo para talleres en `/para-talleres` (*"Tu taller funciona. Hagamos que venda más. Así de ici."*): Hero, *El problema*, *Cómo funciona*, *Beneficios*, *FAQ Talleres* y *Cierre / CTA final*.

### Fase 2 — Supabase, Autenticación y Cuenta del Ciclista (completada)
- Conectar `@supabase/ssr` (clientes server/browser y middleware de sesión en `src/proxy.ts`).
- Crear esquema SQL inicial en `supabase/migrations/`: perfiles, roles (`cyclist`, `workshop`, `admin`), bicicletas (con `tipo` obligatorio), pautas de componentes y buckets de Storage.
- Implementar registro corto (`R1`/`P3`), ingreso (`R4`), recuperación de contraseña (`Q5`) y verificación de correo sin bloquear la reserva en curso (`M6`).
- Construir inicio autenticado (`R5` + `Q10`) y **Mi perfil en 4 pestañas** (`C6` + `PF1–PF5`): *Mis reservas*, *Mis bicicletas* (modal en misma página `Q14` y *Archivar* `M5`), *Historial* y *Mis datos* (con canal de aviso preferido).

### Fase 3 — Buscador Técnico y Flujo Completo de Reserva (completada)
- Conectar `/buscar` a Supabase con filtro técnico real (`A2`: servicio + comuna o `?ubicacion=` + tipo de bici + frenos + transmisión, soportando *"No sé"*).
- Implementar flujo completo de reserva: selección de fecha/hora según cupos (`P6`), datos de bicicleta/contacto o sesión (`P4`/`P7`), checkout (`P8`) y confirmación (`P9`).
- Implementar gestión de reserva para **invitado mediante token seguro** (`Q8`), reagendamiento único sin costo hasta 24 h antes y cancelación según política vigente.

### Fase 4 — Portal de Talleres, Cierre con QR y Aprobación Admin (completada)
- Construir flujo de inscripción del taller (`T1–T5`): datos y foto, catálogo 1:1 de servicios con precio fijo IVA incluido y plazo de entrega estimado, compatibilidad técnica (`T4`) y revisión.
- Construir panel operativo del taller (`T6–T9`): configuración de horarios/cupos diarios y bloqueos (`T6`), bandeja de reservas confirmadas con recepción de bici y *no-show* (`T7`), cierre de servicio con pauta de 3 estados + generación de QR (`T8`), y confirmación de retiro por escaneo o código (`T9`).
- Implementar calificación verificada en 5 dimensiones tras retiro QR y backoffice en `/admin`.

### Fase 4.5 — Panel Superadmin, Cupones y Auditoría (completada)
- Construir centro de control unificado `/admin` con barra lateral propia (*Resumen KPIs*, *Talleres*, *Clientes y equipo*, *Reservas globales*, *Cupones*, *Reseñas*, *Auditoría*), redirigiendo `/admin/talleres` hacia `/admin?tab=talleres`.
- Talleres: aprobación/rechazo/suspensión/reactivación, comisión % editable por taller y toggle **Taller destacado** en `/buscar`.
- Clientes y equipo: baja lógica reversible (suspensión con motivo bloqueando acceso y nuevas reservas), vista de bicicletas/reservas y promoción/cambio de roles (`cyclist`, `workshop`, `admin`).
- Reservas globales y moderación de reseñas: cancelación con reembolso 100%, resolución forzada de disputas y ocultación/restauración de reseñas con recálculo automático del promedio del taller.
- Cupones de descuento (globales o por taller, porcentaje o monto fijo CLP, vigencia y tope de usos) integrados al checkout en `/reservar/[slug]` y registro automático de auditoría (`admin_audit_logs`).

### Fase 5 — Pagos Reales, Notificaciones y Despliegue Productivo (implementada en código — pendiente credenciales externas)
- [x] **Resend** (`src/lib/email/resend.ts` y `templates.ts`): conectado a reserva confirmada, recordatorio 24 h antes, bici lista con QR (`T8`), retiro + invitación a calificar (`T9`), cancelaciones y decisión de taller *(pendiente verificar dominio propio en DNS y remover `RESEND_OVERRIDE_TO` para envíos directos en producción)*.
- [x] **Mercado Pago Split directo** (`src/lib/payments/mercadopago.ts`, `/api/mercadopago/oauth/*`, `/api/mercadopago/webhook`): vinculación OAuth de talleres desde pestaña **Pagos MP** en `/talleres`, creación de Checkout Pro con `marketplace_fee`, webhook idempotente (`payment_webhook_events`) y reembolsos automáticos en cancelaciones *(con fallback automático a modo confirmado sin cobro si faltan credenciales o el taller aún no vincula MP)*.
- [x] **Capa WhatsApp Business API** (`src/lib/notifications/whatsapp.ts` y `dispatch.ts`): implementada en modo inactivo/dormant (`WHATSAPP_ENABLED=false`) con despachador unificado por canal preferido + auditoría en `notification_logs`.
- [x] **Tareas programadas (`vercel.json` + `/api/cron/*`)**: expiración de reservas con pago pendiente (`/api/cron/expire-payments`, `*/15 * * * *`) y recordatorios 24 h antes (`/api/cron/reminders`, `0 * * * *`) protegidos con `CRON_SECRET`, más migración SQL aplicada en Supabase Local (`20261212121405_phase5_mercadopago_split_cron_notifications.sql`). *(Nota: en Vercel Hobby la cadencia mínima de cron es diaria; ajustar `vercel.json` si el proyecto usa plan Hobby).*
- [ ] Cargar credenciales de producción en Vercel (`SUPABASE_SECRET_KEY`, `MERCADOPAGO_*`, `CRON_SECRET`, `RESEND_FROM_EMAIL` con dominio verificado), aplicar la migración `20261212121405` en Supabase Cloud (`dmttbjuytykykzruljpe`) cuando se apruebe y activar WhatsApp cuando corresponda (`WHATSAPP_ENABLED=true`).
