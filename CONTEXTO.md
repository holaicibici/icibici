# CONTEXTO.md — Resumen Ejecutivo y Estado Actual de **icibici**

> Archivo de traspaso (*handoff*) para continuar el desarrollo en una nueva conversación sin perder contexto técnico, decisiones de negocio ni configuración de entorno.
> **Última actualización:** 2026-12-09 (último commit en `origin/main`: `d3f49f8`).

---

## 1. Resumen del proyecto y estado actual de fases

**icibici** es un marketplace chileno de agendamiento para talleres de bicicletas construido con:
- **Frontend / Fullstack:** Next.js `16.5.1` (App Router, Turbopack, Cache Components `await io()`), React `19.3.1`, TypeScript, Tailwind CSS v4, Lucide icons, Framer Motion (`motion/react`).
- **Backend / DB:** Supabase (`@supabase/ssr`, `@supabase/supabase-js`, Auth, Postgres + RLS + `SECURITY DEFINER` RPCs, Storage).
- **Correos:** Resend (`resend` SDK) ya integrado en modo prueba.
- **Pagos:** Simulados hasta completar Mercado Pago Split directo (pendiente en Fase 5).

### Estado por fase (ver detalle en `PLAN.md`)
- **Fase 1 (Completada + pulida):** Landing Page completa (`/`), diseño *Ocean Blue Serenity* (`#023E8A`, `#0077B6`, `#CAF0F8`, `#F7FBFE`), hero full-screen con `public/images/ima_hero.jpg`, logo `public/logo_icibici.png` en `Navbar` y `Footer`, y microinteracciones `motion/react` en `src/components/motion/`.
- **Fase 2 (Completada):** Autenticación (`/ingresar`, `/registro`, `/recuperar-clave`), perfiles con roles (`cyclist`, `workshop`, `admin`), bicicletas (`bikes`) y estado de componentes (`bike_component_statuses`), dashboard `/mi-cuenta` y `/mi-perfil` (`max-w-7xl`, 4 pestañas).
- **Fase 3 (Completada):** Buscador técnico (`/buscar`) con soporte *"No sé"*, flujo de reserva (`/reservar/[slug]`) con cupos reales y gestión por token invitado (`/mi-reserva/[token]`).
- **Fase 4 (Completada):** Onboarding de talleres (`/talleres/inscribir`), panel operativo del taller (`/talleres` con `Reservas`, checklist 3 estados `T8`, validación de retiro QR `T9` + sincronización automática `A1` de componentes, `Horarios y cupos` `T6`, `Servicios y tarifas`), evaluación verificada en 5 dimensiones (`B4`).
- **Fase 4.5 (Completada):** Centro de control **Superadmin** unificado en `/admin` (con barra lateral de 7 módulos: *Resumen KPIs*, *Talleres*, *Clientes y equipo*, *Reservas globales*, *Cupones*, *Reseñas*, *Auditoría*), redirección desde `/admin/talleres`, talleres destacados (`is_featured`), comisiones editables (`commission_rate_pct`), cupones integrados al checkout (`PEDAL20` probado), baja lógica reversible (`is_suspended`), moderación de reseñas y `admin_audit_logs`.
- **Fase 5 (En curso — Resend en modo prueba):** Falta dominio verificado en Resend, Mercado Pago Split directo, WhatsApp Business API, cron jobs y verificación final en Vercel.

---

## 2. Decisiones de diseño y UX ya cerradas

1. **Acceso por rol tras login (`src/app/ingresar/actions.ts`):**
   - `admin` → `/admin`
   - `workshop` → `/talleres`
   - `cyclist` → `/mi-cuenta`
   - Cuentas con `is_suspended = true` son rechazadas al iniciar sesión y bloqueadas en `/mi-cuenta`, `/mi-perfil`, `/talleres` y `/admin` mediante `SuspendedAccountBanner.tsx`.
2. **Ancho de dashboards:** `max-w-7xl` consistente en landing, `/mi-cuenta`, `/mi-perfil`, `/talleres` y `/admin`.
3. **Animaciones (`src/components/motion/`):**
   - `MagneticButton.tsx`: **el botón completo permanece estático en su zona** (`0px` desplazamiento exterior); solo animan el *text-slide* vertical interno, el avance de ícono (`x: 3` / `-1.5`) y `whileTap={{ scale: 0.97 }}`.
   - `Navbar.tsx` usa `public/logo_icibici.png` (`582×402`) con `mix-blend-multiply` para integrarse en header blanco y footer `#F7FBFE`.
   - Todos los componentes de movimiento están aislados como Client Components para mantener las secciones Server Components de la landing prerenderizadas estáticamente (`○ /`).
4. **Cálculo actual de alertas de repuestos (ciclista):** Hoy los estados (`bien`, `revisar_pronto`, `cambiar_ahora`) en `bike_component_statuses` los actualiza el mecánico al cerrar servicio (`T8`) y confirmar el retiro QR (`T9` → sincronización `A1`). *(Aún no existe cálculo automático por km/Odómetro desde Strava).*

---

## 3. Rutas y arquitectura clave

### Páginas (`src/app/`)
- `/` (`page.tsx`) — Landing principal
- `/buscar` — Buscador técnico de talleres (ordena `is_featured` primero en *Recomendados*)
- `/reservar/[slug]` — Flujo de reserva en 3 pasos + aplicación de cupones (`validate_coupon` + `create_booking`)
- `/mi-reserva/[token]` — Seguimiento invitado/autenticado, QR, reagendar, cancelar, informe técnico y evaluación 5 dimensiones
- `/para-talleres` — Landing informativa para talleres
- `/talleres/inscribir` — Postulación de nuevo taller
- `/talleres` — Panel operativo del taller
- `/ingresar`, `/registro`, `/registro/revisa-tu-correo`, `/recuperar-clave`, `/recuperar-clave/nueva` — Auth
- `/mi-cuenta`, `/mi-perfil` — Dashboard ciclista
- `/admin` (`admin/page.tsx`) — Centro de control Superadmin (7 pestañas vía `?tab=`)
- `/admin/talleres` — Redirige a `/admin?tab=talleres`
- `/terminos` — Términos y política de cancelación

### Correos Resend (`src/lib/email/`)
- `templates.ts`: 5 plantillas HTML (*Ocean Blue Serenity*) + versión texto plano:
  1. Confirmación de reserva + enlace `Q8`
  2. Bicicleta lista para retirar con QR e informe mecánico (`T8`)
  3. Retiro confirmado + invitación a calificar (`T9`)
  4. Cancelación (por ciclista, taller o admin) con % de reembolso
  5. Aprobación / rechazo / suspensión de taller
- `resend.ts`: envío **no bloqueante** (`RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `RESEND_OVERRIDE_TO`). Cuando `RESEND_OVERRIDE_TO` está definido, redirige todo ahí y agrega un banner con el destinatario original.

---

## 4. Base de datos, migraciones y entornos

### Migraciones en `supabase/migrations/` (todas aplicadas en Local Y Cloud)
1. `20261207163743_phase2_auth_profiles_bikes.sql`
2. `20261207190000_phase3_workshops_bookings.sql`
3. `20261207190500_phase3_revoke_public_claim_booking.sql`
4. `20261207191000_phase3_fix_reschedule_ambiguous_columns.sql`
5. `20261208100000_phase4_workshops_portal_qr_reviews_admin.sql`
6. `20261208100500_phase4_fix_plpgsql_variable_conflict.sql` (`#variable_conflict use_column`)
7. `20261208120000_phase4_5_superadmin_coupons_audit.sql` (en Cloud quedó registrada como `20261208152602_phase4_5_superadmin_coupons_audit`)

> **Regla técnica Postgres/PL/pgSQL:** En funciones `RETURNS TABLE(...)`, incluir siempre `#variable_conflict use_column` justo después de `as $$` para evitar ambigüedad con parámetros `OUT`.

### Estado actual de los entornos
- **Supabase Cloud (`dmttbjuytykykzruljpe`):** Todas las migraciones hasta **Fase 4.5** están aplicadas en producción.
- **Supabase Local:** Puertos `54420–54429` (API: `http://127.0.0.1:54421`, DB: `127.0.0.1:54422`, Studio: `http://127.0.0.1:54423`, Mailpit: `http://127.0.0.1:54424`). *(Hay otros contenedores Docker en puertos `5432x` de otro proyecto `agenda` — no tocarlos).*
- **`.env.local` (ignorado por Git):** Apunta actualmente a **Supabase Local** (`NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54421`, `NEXT_PUBLIC_SITE_URL=http://localhost:3000`) y tiene cargadas las variables de Resend en modo prueba (`RESEND_API_KEY`, `RESEND_FROM_EMAIL=icibici <onboarding@resend.dev>`, `RESEND_OVERRIDE_TO=holaicibici@gmail.com`).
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
- **Next.js 16:** Ver `AGENTS.md` (App usa Cache Components / PPR con `await io()` en páginas dinámicas protegidas por `<Suspense>`).
- **Seguridad / Secrets:** Nunca guardar claves reales (`RESEND_API_KEY`, service role keys) en archivos `.md` ni commitear `.env*` (salvo `.env.example`).
- **Cambios locales pendientes de commit (al momento de generar este archivo):**
  - `src/components/layout/Navbar.tsx` (nuevo `logo_icibici.png` con `mix-blend-multiply`)
  - `src/components/motion/MagneticButton.tsx` (botón exterior estático)
  - `public/logo_icibici.png`
  - Actualizaciones de `PLAN.md` y este `CONTEXTO.md`.

---

## 6. Próximos pasos sugeridos para el siguiente chat

1. Si no se ha hecho commit aún de los últimos cambios (logo + botón estático + `PLAN.md` + `CONTEXTO.md`), hacer `commit` y `push` a `origin/main`.
2. Configurar **dominio propio verificado en Resend** (actualizar `RESEND_FROM_EMAIL` y quitar `RESEND_OVERRIDE_TO` en `.env.local` y en Vercel).
3. En **Vercel** (proyecto conectado a GitHub `xngar/icibici`): confirmar variables `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SITE_URL`, `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, y crear/promover al menos un usuario `admin` en Supabase Cloud para acceder a `/admin` en producción.
4. Continuar **Fase 5**:
   - **Mercado Pago Split directo** (OAuth de talleres + preferencias con `marketplace_fee` calculada desde `workshops.commission_rate_pct` + webhook idempotente + reembolsos automáticos en cancelaciones).
   - **WhatsApp Business API** (avisos críticos según `preferred_notification_channel`).
   - **Cron / recordatorios** (recordatorio de cita 24 h antes y limpieza de pagos expirados).
