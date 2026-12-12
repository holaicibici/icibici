# CONTEXTO.md — Resumen Ejecutivo y Estado Actual de **icibici**

> Archivo de traspaso (*handoff*) para continuar el desarrollo en una nueva conversación sin perder contexto técnico, decisiones de negocio ni configuración de entorno.
> **Última actualización:** 2026-12-12 (último commit en `origin/main`: `266d51f`, más implementación completa de Fase 5 pendiente de commit).

---

## 1. Resumen del proyecto y estado actual de fases

**icibici** es un marketplace chileno de agendamiento para talleres de bicicletas construido con:
- **Frontend / Fullstack:** Next.js `16.5.1` (App Router, Turbopack, Cache Components `await io()`), React `19.3.1`, TypeScript, Tailwind CSS v4, Lucide icons, Framer Motion (`motion/react`).
- **Backend / DB:** Supabase (`@supabase/ssr`, `@supabase/supabase-js`, Auth, Postgres + RLS + `SECURITY DEFINER` RPCs, esquema `private`, Storage).
- **Correos y Notificaciones:** Resend (`resend` SDK) con 6 plantillas HTML + capa **WhatsApp Business Cloud API** implementada en modo inactivo (`WHATSAPP_ENABLED=false`) detrás del despachador unificado `src/lib/notifications/dispatch.ts`.
- **Pagos:** **Mercado Pago Split directo** implementado en código (`marketplace_fee`, OAuth de talleres, webhook idempotente y reembolsos automáticos), con fallback automático a modo confirmado sin cobro cuando faltan credenciales MP o el taller aún no vincula su cuenta.

### Estado por fase (ver detalle en `PLAN.md`)
- **Fase 1 (Completada + pulida):**
  - Landing principal (`/`) con paleta *Ocean Blue Serenity* (`#023E8A`, `#0077B6`, `#CAF0F8`, `#F7FBFE`) y sin líneas divisorias entre secciones:
    - **Hero (`HeroSection.tsx` + `HeroBackgroundCarousel.tsx`):** carrusel automático de 3 fotos con *crossfade* cada 5 s e inicio aleatorio sin flash de hidratación, titular *"Agendar tu bici nunca fue tan ICI."*, bajada *"Agenda al tiro. Así de ici."*, buscador en orden `Servicio` → `Tipo de bicicleta` → `Región, comuna o barrio` (input de texto conectado a `?comuna=` o `?ubicacion=` en `/buscar`) y cápsula centrada `Ingresar / Crear cuenta` en `bg-black/50`.
    - **4 pasos. Así de ICI:** `HowItWorksSection.tsx` (4 tarjetas en fila sobre blanco) + `HowItWorksAltSection.tsx` (réplica alternativa estilo ilustración + tarjetas apiladas montada debajo para comparación visual), ambas con la tarjeta *"¿Me pueden cobrar algo que no reservé?"*.
    - **Lo que icibici hace por ti (y por tu bici):** `BenefitsBentoSection.tsx` con los 5 bloques en grilla Bento.
    - **Talleres destacados:** `FeaturedWorkshopsSection.tsx` (4 talleres reales con enlace directo a `/reservar/[slug]`).
    - **Preguntas frecuentes y cierre:** `FaqSection.tsx` (7 preguntas) y `FinalCtaSection.tsx` (*"¿Tu bici está pidiendo taller? Agéndala al tiro."*).
    - **Secciones ocultas temporalmente en `src/app/page.tsx`:** `ServicesCatalogSection` y `VerifiedRatingsSection` comentadas sin borrar su código.
  - Landing para talleres (`/para-talleres`): página editorial completa a ancho completo (*"Tu taller funciona. Hagamos que venda más. Así de ici."*) con Hero, problema, 4 pasos, 6 beneficios, 6 FAQ y CTA final.
- **Fase 2 (Completada):** Autenticación (`/ingresar`, `/registro`, `/recuperar-clave`), perfiles con roles (`cyclist`, `workshop`, `admin`), bicicletas (`bikes`) y estado de componentes (`bike_component_statuses`), dashboard `/mi-cuenta` y `/mi-perfil` (`max-w-7xl`, 4 pestañas).
- **Fase 3 (Completada):** Buscador técnico (`/buscar`) con soporte *"No sé"* y `?ubicacion=`, flujo de reserva (`/reservar/[slug]`) con cupos reales y retención de pago pendiente, y gestión por token invitado (`/mi-reserva/[token]`).
- **Fase 4 (Completada):** Onboarding de talleres (`/talleres/inscribir`), panel operativo del taller (`/talleres` con 5 pestañas: `Reservas`, `Confirmar retiro QR`, `Horarios y cupos`, `Servicios y tarifas` y `Pagos MP`), checklist 3 estados (`T8`), validación de retiro QR (`T9` + sincronización automática `A1`) y evaluación verificada en 5 dimensiones (`B4`).
- **Fase 4.5 (Completada):** Centro de control **Superadmin** unificado en `/admin` (7 módulos vía `?tab=`), redirección desde `/admin/talleres`, talleres destacados (`is_featured`), comisiones editables (`commission_rate_pct`), cupones integrados al checkout (`PEDAL20`), baja lógica reversible (`is_suspended`), moderación de reseñas y `admin_audit_logs`.
- **Fase 5 (Implementada en código y aplicada en Supabase Local — pendiente llaves externas):**
  - **Mercado Pago Split directo:** OAuth por taller, preferencias con `marketplace_fee`, webhook idempotente (`payment_webhook_events`) y reembolsos automáticos en cancelaciones de ciclista, taller o admin.
  - **Notificaciones unificadas + WhatsApp inactivo:** Resend (incluyendo plantilla de recordatorio 24 h) + cliente Meta Cloud API dormido mientras `WHATSAPP_ENABLED` no sea `"true"`, con respaldo por correo cuando un usuario eligió WhatsApp y auditoría en `notification_logs`.
  - **Cron jobs (`vercel.json`):** `/api/cron/expire-payments` (`expire_pending_bookings`) y `/api/cron/reminders` protegidos con `CRON_SECRET`.
  - **Migración SQL Fase 5** (`20261212121405_phase5_mercadopago_split_cron_notifications.sql`): aplicada **solo en Supabase Local**; pendiente empujar a Cloud (`dmttbjuytykykzruljpe`) y cargar variables en Vercel al pasar a producción.

---

## 2. Decisiones de diseño y UX ya cerradas

1. **Acceso por rol tras login (`src/app/ingresar/actions.ts`):**
   - `admin` → `/admin`
   - `workshop` → `/talleres`
   - `cyclist` → `/mi-cuenta`
   - Cuentas con `is_suspended = true` son rechazadas al iniciar sesión y bloqueadas en `/mi-cuenta`, `/mi-perfil`, `/talleres` y `/admin` mediante `SuspendedAccountBanner.tsx`.
2. **Ancho de dashboards:** `max-w-7xl` consistente en landing, `/mi-cuenta`, `/mi-perfil`, `/talleres` y `/admin`.
3. **Animaciones y prerenderizado (`src/components/motion/`):**
   - `MagneticButton.tsx`: **el botón completo permanece estático en su zona** (`0px` desplazamiento exterior); solo animan el *text-slide* vertical interno, el avance de ícono (`x: 3` / `-1.5`) y `whileTap={{ scale: 0.97 }}`.
   - `Navbar.tsx` usa `public/logo_icibici.png` (`582×402`) con `mix-blend-multiply` y apunta a `/#como-funciona`, `/#talleres-destacados`, `/#preguntas-frecuentes` y `/para-talleres`.
   - Todos los componentes interactivos/motion están aislados como Client Components para mantener `/` y `/para-talleres` prerenderizadas estáticamente (`○ /`, `○ /para-talleres`).
4. **Cálculo actual de alertas de repuestos (ciclista):** Hoy los estados (`bien`, `revisar_pronto`, `cambiar_ahora`) en `bike_component_statuses` los actualiza el mecánico al cerrar servicio (`T8`) y confirmar el retiro QR (`T9` → sincronización `A1`). *(Aún no existe cálculo automático por km/Odómetro desde Strava).*

---

## 3. Rutas y arquitectura clave

### Páginas (`src/app/`)
- `/` (`page.tsx`) — Landing principal (estática `○ /`)
- `/buscar` — Buscador técnico de talleres (`?servicio=`, `?comuna=`, `?ubicacion=`, `?tipo=`, `?frenos=`, `?transmision=`, `?orden=`, `?bici=`)
- `/reservar/[slug]` — Flujo de reserva en 3 pasos + cupones + checkout Mercado Pago Split (o confirmado sin cobro si no hay vinculación/llaves MP)
- `/mi-reserva/[token]` — Seguimiento invitado/autenticado, retorno `?pago=aprobado|pendiente|rechazado`, retención `pending_payment`, QR, reagendar, cancelar (con reembolso automático MP), informe técnico y evaluación 5 dimensiones
- `/para-talleres` — Landing editorial completa para talleres (estática `○ /para-talleres`)
- `/talleres/inscribir` — Postulación de nuevo taller
- `/talleres` — Panel operativo del taller (5 pestañas: `reservas`, `retiro-qr`, `agenda`, `servicios`, `pagos`)
- `/ingresar`, `/registro`, `/registro/revisa-tu-correo`, `/recuperar-clave`, `/recuperar-clave/nueva` — Auth
- `/mi-cuenta`, `/mi-perfil` — Dashboard ciclista
- `/admin` (`admin/page.tsx`) — Centro de control Superadmin (7 pestañas vía `?tab=`)
- `/admin/talleres` — Redirige a `/admin?tab=talleres`
- `/terminos` — Términos y política de cancelación

### Rutas API y Cron (`src/app/api/`, `vercel.json`, `src/proxy.ts`)
- `/api/mercadopago/oauth/start` — Inicia flujo OAuth de Mercado Pago para el taller autenticado
- `/api/mercadopago/oauth/callback` — Valida `state` HMAC + sesión e invoca `service_upsert_workshop_mp_credentials`
- `/api/mercadopago/webhook` — Webhook idempotente (`payment_webhook_events`), valida firma HMAC si existe `MERCADOPAGO_WEBHOOK_SECRET`, actualiza `bookings` y dispara confirmación al aprobarse
- `/api/cron/expire-payments` — Ejecuta `expire_pending_bookings()` (protegido con `CRON_SECRET`)
- `/api/cron/reminders` — Envía recordatorios 24 h antes y marca `reminder_24h_sent_at` (protegido con `CRON_SECRET`)
- `src/proxy.ts`: excluye `api/mercadopago/webhook` y `api/cron` del middleware de sesión

### Correos, Notificaciones, Pagos y Admin (`src/lib/`)
- `src/lib/email/templates.ts` y `resend.ts`: 6 plantillas HTML (*Ocean Blue Serenity*) + texto plano (`booking_confirmed`, `booking_reminder_24h`, `bike_ready_qr`, `pickup_review_invite`, `booking_cancelled`, `workshop_decision`). En modo prueba, `RESEND_OVERRIDE_TO` redirige todos los correos salientes e inserta un banner con el destinatario original.
- `src/lib/notifications/whatsapp.ts` y `dispatch.ts`: cliente Meta Cloud API (`v21.0`) inactivo mientras `WHATSAPP_ENABLED` no sea `"true"`, más despachador unificado con respaldo por correo y registro en `notification_logs`.
- `src/lib/payments/mercadopago.ts`: OAuth, refresh automático de tokens, `createSplitCheckoutPreference` (`marketplace_fee`), `fetchMercadoPagoPayment`, `verifyMercadoPagoWebhookSignature` y `refundBookingPaymentIfNeeded`.
- `src/lib/supabase/admin.ts`: cliente servidor `service_role` (`SUPABASE_SECRET_KEY` / `SUPABASE_SERVICE_ROLE_KEY`) exclusivo para servidor.

---

## 4. Base de datos, migraciones y entornos

### Migraciones en `supabase/migrations/`
- **Aplicadas en Local Y Cloud (1–7):**
  1. `20261207163743_phase2_auth_profiles_bikes.sql`
  2. `20261207190000_phase3_workshops_bookings.sql`
  3. `20261207190500_phase3_revoke_public_claim_booking.sql`
  4. `20261207191000_phase3_fix_reschedule_ambiguous_columns.sql`
  5. `20261208100000_phase4_workshops_portal_qr_reviews_admin.sql`
  6. `20261208100500_phase4_fix_plpgsql_variable_conflict.sql` (`#variable_conflict use_column`)
  7. `20261208120000_phase4_5_superadmin_coupons_audit.sql` (en Cloud registrada como `20261208152602_phase4_5_superadmin_coupons_audit`)
- **Aplicada SOLO en Supabase Local (8):**
  8. `20261212121405_phase5_mercadopago_split_cron_notifications.sql` *(incluye `private.workshop_mp_credentials`, `payment_webhook_events`, `notification_logs`, `create_booking` de 18 argumentos y RPCs `service_*` / `expire_pending_bookings`; pendiente aplicar en Cloud al pasar a producción)*

> **Regla técnica Postgres/PL/pgSQL:** En funciones `RETURNS TABLE(...)`, incluir siempre `#variable_conflict use_column` justo después de `as $$` para evitar ambigüedad con parámetros `OUT`.

### Estado actual de los entornos
- **Supabase Cloud (`dmttbjuytykykzruljpe`):** Todas las migraciones hasta **Fase 4.5** están aplicadas en producción.
- **Supabase Local:** Puertos `54420–54429` (API: `http://127.0.0.1:54421`, DB: `127.0.0.1:54422`, Studio: `http://127.0.0.1:54423`, Mailpit: `http://127.0.0.1:54424`). *(Hay otros contenedores Docker en puertos `5432x` de otro proyecto `agenda` — no tocarlos).*
- **`.env.local` (ignorado por Git):** Apunta actualmente a **Supabase Local** (`NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54421`, `NEXT_PUBLIC_SITE_URL=http://localhost:3000`) y tiene cargadas las variables de Resend en modo prueba (`RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `RESEND_OVERRIDE_TO`).
- **`.env.example`:** Actualizado con la plantilla completa de variables para Supabase, Resend, Mercado Pago Split, WhatsApp (inactivo) y `CRON_SECRET`.
- **`.env.supabase-cloud` (ignorado por Git):** Respaldo de las variables de Supabase Cloud para restaurar cuando se pruebe contra Cloud.

### Usuarios de prueba en Supabase Local
| Rol | Correo | Contraseña |
| :--- | :--- | :--- |
| Ciclista | `demo@icibici.cl` | `Icibici2026!` |
| Taller (`Taller Los Leones`) | `taller@icibici.cl` | `Icibici2026!` |
| Superadmin | `admin@icibici.cl` | `Icibici2026!` |

---

## 5. Notas operativas y reglas de entorno

- **SO / Shell:** Windows con **PowerShell 5.1**. No usar `&&` ni `||`; encadenar con `;` y verificar `$LASTEXITCODE`.
- **Supabase CLI en Windows:** Usar `cmd /c ".\node_modules\.bin\supabase.cmd <comando> < NUL"` (con timeout) en lugar de `npx supabase` directo para evitar bloqueos por stdin, y generar tipos con `cmd /c ".\node_modules\.bin\supabase.cmd gen types typescript --local < NUL > src\types\database.ts"` para preservar UTF-8 sin BOM/UTF-16LE.
- **Next.js 16:** Ver `AGENTS.md` (Cache Components / PPR con `await io()` en páginas dinámicas protegidas por `<Suspense>`, y `loading="eager"` en imágenes críticas en lugar del prop `priority` deprecado).
- **Vercel Cron:** `vercel.json` programa `/api/cron/expire-payments` cada 15 min (`*/15 * * * *`) y `/api/cron/reminders` cada 1 hora (`0 * * * *`). En **Vercel Hobby** solo se permiten crons diarios; si el despliegue corre en Hobby, ajustar los `schedule` a cadencia diaria antes de subir.
- **Seguridad / Secrets:** Nunca guardar claves reales (`RESEND_API_KEY`, `SUPABASE_SECRET_KEY`, `MERCADOPAGO_*`, `CRON_SECRET`) en archivos `.md` ni commitear `.env*` (salvo `.env.example`).
- **Cambios locales pendientes de commit (Fase 5):**
  - Migración local y tipos: `supabase/migrations/20261212121405_phase5_mercadopago_split_cron_notifications.sql`, `src/types/database.ts`, `src/lib/supabase/admin.ts`
  - Pagos, notificaciones y cron: `src/lib/payments/mercadopago.ts`, `src/lib/notifications/*`, `src/lib/email/*`, `src/app/api/mercadopago/*`, `src/app/api/cron/*`, `vercel.json`, `src/proxy.ts`
  - Integración en flujo y dashboards: `src/lib/bookings.ts`, `src/app/reservar/[slug]/*`, `src/components/reservar/BookingFlowClient.tsx`, `src/app/mi-reserva/[token]/*`, `src/components/reservas/BookingDetailManager.tsx`, `src/app/talleres/*`, `src/components/talleres/WorkshopDashboardClient.tsx`, `src/app/admin/actions.ts`
  - Documentación: `.env.example`, `PLAN.md`, `CONTEXTO.md`
  - *(Nota: `public/referencia.png` es una imagen local de referencia sin seguimiento de Git; no subirla a producción).*

---

## 6. Próximos pasos sugeridos para el siguiente chat

1. Hacer `commit` y `push` a `origin/main` con toda la implementación de Fase 5 (excluyendo `public/referencia.png`).
2. En `/` (`src/app/page.tsx`), decidir entre `HowItWorksSection` o `HowItWorksAltSection` para retirar la variante duplicada, y confirmar si `ServicesCatalogSection` y `VerifiedRatingsSection` siguen ocultos o se eliminan/reactivan.
3. Aplicar la migración `20261212121405_phase5_mercadopago_split_cron_notifications.sql` en **Supabase Cloud** (`dmttbjuytykykzruljpe`) cuando se pase a producción.
4. En **Vercel** (proyecto conectado a GitHub `xngar/icibici`): configurar `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `NEXT_PUBLIC_SITE_URL`, `RESEND_API_KEY`, `RESEND_FROM_EMAIL` (con dominio verificado y sin `RESEND_OVERRIDE_TO`), `MERCADOPAGO_ACCESS_TOKEN`, `MERCADOPAGO_CLIENT_ID`, `MERCADOPAGO_CLIENT_SECRET`, `MERCADOPAGO_WEBHOOK_SECRET`, `CRON_SECRET`, revisar cadencia de `vercel.json` según plan Vercel y promover al menos un usuario `admin` en Cloud.
5. Cuando decidas conectar WhatsApp Business API en producción, cargar `WHATSAPP_ENABLED=true`, `WHATSAPP_ACCESS_TOKEN` y `WHATSAPP_PHONE_NUMBER_ID`.
