# Brief del Proyecto — icibici

> **Fuente:** Tablero de Miro [icibici](https://miro.com/app/board/uXjVERFa8TI=/)  
> **Fecha de extracción:** 2026-12-04  
> **Estado del tablero:** Prototipo funcional de flujos y pantallas (`P1–P9`, `R1–R9`, `PF1–PF5`, `T1–T9`, `C1–C6`) con revisión UX/UI de quiebres (`Q1–Q21`) y prioridades (`A1–A6`, `M1–M7`, `B1–B4`).

---

## 1. Resumen ejecutivo

**icibici** (`www.icibici.cl`) es una plataforma digital para conectar **ciclistas** con **talleres de bicicletas** de su comuna, permitiendo buscar servicios de mantención o reparación, comparar talleres por calificación, cercanía, disponibilidad y precio fijo, agendar una hora en línea y dar seguimiento al estado y desgaste de cada bicicleta.

### Propuesta de valor
- **Para ciclistas:** *"Agenda fácil, rápida e informada — Agenda tu bici, al tiro. Busca el servicio que necesitas y compara los talleres de tu comuna."* Menor fricción para reservar (con opción de invitado o cuenta registrada) y visibilidad del historial de visitas y desgaste de componentes.
- **Para talleres:** Canal de captación de reservas filtradas según las marcas, tipos de bicicleta, frenos y transmisiones que efectivamente atienden, con gestión de agenda, control de entregas por código QR y reputación verificada.

### Objetivo de producto (definido en el tablero)
> *Poca fricción para agendar, con suficiente dato para seguir el desgaste de piezas por bicicleta.*

### Contexto operativo observado en los prototipos
- **Mercado inicial:** Chile (comunas observadas: Providencia, Ñuñoa, Las Condes, Santiago Centro, Vitacura, La Reina).
- **Moneda y tributación:** Pesos chilenos (`$`), precios fijos con IVA incluido.
- **Canales de notificación contemplados:** Correo electrónico y WhatsApp (`+56 9 ...`).

---

## 2. Actores y roles

| Actor | Descripción | Capacidades principales |
|---|---|---|
| **Ciclista invitado** | Usuario sin cuenta iniciada. | Busca servicio y comuna, ve talleres (y tras el paso de decisión, precios/horas), ingresa sus datos y los de su bici, agenda y paga. *(Pendiente: acceso a gestionar su reserva vía enlace en correo, `Q8`).* |
| **Ciclista registrado** | Usuario con cuenta verificada. | Inicia sesión, agenda con datos/bicis guardadas, administra múltiples bicicletas, revisa estado/desgaste de componentes, re-agenda (1 vez sin costo) o cancela reservas, consulta historial y califica talleres. |
| **Taller / Mecánico** | Negocio de reparación/mantención. | Se inscribe en *icibici Talleres*, define servicios y precios fijos, indica qué bicis atiende, configura horarios y bloqueos, toma/reprograma/rechaza reservas, cierra servicios con pauta de desgaste + QR de retiro y confirma entregas. |
| **Equipo icibici (Admin)** | Operación de la plataforma. | Aprueba la inscripción de talleres antes de habilitar sus paneles de horarios y reservas (`T6–T7`). |

---

## 3. Alcance funcional por módulo

### 3.1. Flujo de búsqueda y reserva del ciclista (`P1` a `P9`)

Todos los caminos pasan por la confirmación o captura de datos de la bicicleta antes de mostrar disponibilidad horaria.

1. **`P1 · Inicio`**: Hero con buscador por **Servicio** y **Comuna** + botón *Buscar talleres*. Accesos directos para usuarios registrados (*Ingresar*) y nuevos (*Regístrate*).
2. **`P2 · Talleres sin precio`**: Listado de talleres que realizan el servicio en la comuna (y cercanas), ordenable por *Recomendados*, *Mejor puntuados* o *Más cercanos*. Muestra foto, comuna, distancia, tipos de bici atendidos, nota (ej. `9,2 · Excelente · 128 opiniones`), pero mantiene el precio oculto tras el CTA *Ver precios*.
3. **`P3 · Ver precios (Registro o invitado)`**: Ventana modal con los beneficios de registrarse (*ver precios antes de reservar, horas disponibles, datos y bici guardados*), con opción de crear cuenta/ingresar o **Continuar sin registrarme**.
4. **`P4 · Tus datos y tu bici`**:
   - Datos de contacto del cliente (prellenados si inició sesión).
   - Datos de la bicicleta: **Marca**, **Modelo** (opcional), **Tipo de bicicleta**, **Transmisión** (Mecánica / Electrónica / No lo sé) y **Frenos** (Mecánicos / Hidráulicos / No sé).
5. **`P5 · Talleres con precio y hora`**: Mismo listado de talleres ahora mostrando precio fijo y horas más próximas, ordenable por precio, puntuación, cercanía u hora, con botón *Reservar*.
6. **`P6 · Agenda del taller`**: Ficha del taller elegido con calendario de fechas y bloques horarios disponibles, más botones *Reservar mi hora* o *Volver a la lista de talleres*.
7. **`P7 · Check-in de la reserva`**: Resumen integral antes del pago (taller, día y hora, servicio, bicicleta y datos personales) con enlaces rápidos para editar cada bloque.
8. **`P8 · Pago y condiciones`**: Selección de medio de pago (Tarjeta de crédito / Tarjeta de débito; pasarela por definir), condiciones de servicio/cancelación, aceptación de términos y botón *Pagar*.
9. **`P9 · Reserva confirmada`**: Comprobante de hora reservada (código tipo `IB-20481`). Dispara correo de confirmación al cliente y notificación al taller.

---

### 3.2. Registro, autenticación y cuenta del ciclista (`R1–R9`, `PF1–PF5`, `C6`)

#### Registro y acceso (`R1` a `R4`)
- **`R1 · Registro`**: Creación de cuenta (nombre, correo, teléfono, contraseña, aceptación de términos; en `R1` también pide datos iniciales de la bici, aunque `Q4` sugiere unificar con el registro corto de `P3`).
- **`R2 · Revisa tu correo`**: Confirmación de envío de enlace de verificación con opciones *Reenviar correo* y *Cambiar correo*.
- **`R3 · Correo de verificación`**: Email enviado al ciclista con botón *Verificar mi cuenta* y vigencia del enlace *(plazo por definir)*.
- **`R4 · Ingresar`**: Acceso con correo y contraseña + enlace *Olvidé mi contraseña* *(pantalla faltante `Q5`)*.

#### Área privada del ciclista *(coexisten dos diseños en el tablero + una propuesta unificada)*
- **Versión `R5–R9` (menú superior: Inicio / Mis bicis / Historial):**
  - `R5 · Mi cuenta`: Buscador para agendar, alertas de desgaste, resumen de bicis y última visita.
  - `R6 · Mis bicis`: Listado de bicis con insignia de estado y acciones (*Ver ficha*, *Editar*, *Agendar*, *Eliminar* con confirmación).
  - `R7 · Ficha de la bici`: Kilometraje, horas, % de desgaste por componente (*bien / pronto / cambiar ya*), recomendaciones y CTA *Agendar servicios recomendados*.
  - `R8 · Agregar o editar bici`: Formulario de bici con carga de km desde **Strava** o manual.
  - `R9 · Historial`: Visitas pasadas (taller, servicio, piezas cambiadas, km, total y evaluación), filtrable por bicicleta.
- **Versión `PF1–PF5` (menú lateral *Mi perfil*):**
  - `PF1 · Mis datos personales`: Edición de datos de contacto y recuperación de clave.
  - `PF5 · Mis bicicletas` + `PF2 · Agregar bicicleta`: Tarjetas de bicicletas activas (modelo, frenos, transmisión, última visita, alerta de componente, botones *Agendar*, *Visualizar estado*, *Editar*, *Archivar*).
  - `PF3 · Mis reservas`: Reservas activas confirmadas con opción **Re-agendar una sola vez sin costo** y **Cancelar reserva**.
  - `PF4 · Historial de reservas`: Historial de atenciones pasadas filtrable por bici.
- **Propuesta `C6` (Propuesta de Claude):** Consolida *Mis datos*, *Mis bicicletas*, *Mis reservas* e *Historial* en una única pantalla *Mi perfil* con pestañas y selector de canal de aviso preferido, conectando las barras de desgaste directamente con el cierre del mecánico (`C1–C5`).

---

### 3.3. Portal y operación de talleres (`T1` a `T9` y propuesta `C1–C5`)

#### Inscripción y configuración (`T1` a `T5`)
1. **`T1 · Acceso de talleres`**: Landing e ingreso para talleres ya inscritos o inicio de inscripción.
2. **`T2 · Datos del taller`**: Nombre, dirección, comuna, foto del taller/tienda, correo de acceso, contraseña (mín. 8 caracteres) y teléfono (WhatsApp).
3. **`T3 · Servicios y precios`**: Selección de servicios ofrecidos, asignación de precio fijo (IVA incluido) y descripción opcional (máx. 200 caracteres), más botón *Agregar otro servicio*.
4. **`T4 · Bicis que atiende`**:
   - Marcas que atiende (múltiple o *Todas las marcas*).
   - Tipos de bicicleta que atiende (actúa como filtro hacia los ciclistas).
   - Frenos que repara (*Hidráulicos*, *Mecánicos*) y transmisiones (*Mecánica*, *Electrónica*).
   - Certificación de **taller autorizado** por marca (Sí/No + marcas).
5. **`T5 · Revisar y publicar`**: Resumen de la inscripción previo al envío para aprobación por icibici.

#### Operación diaria (`T6` a `T9`)
6. **`T6 · Horarios y agenda`**:
   - Días de atención (Lunes a Domingo) con hora de apertura y cierre.
   - Restricción de días específicos por tipo de servicio (ej. cierto servicio solo los lunes).
   - Bloqueo de fechas puntuales (vacaciones/feriados), impidiendo bloquear días con reservas existentes.
7. **`T7 · Reservas`**: Bandeja separada en *Por responder* y *Tomadas*, con acciones **Tomar**, **Reprogramar** y **Rechazar**.
8. **`T8 · Cerrar servicio` (Checklist del mecánico)**:
   - Muestra la reserva y datos de la bici, junto a la pauta de componentes según el tipo de bicicleta (ej. para *Urbana*: Pastillas de freno delanteras, Pastillas de freno traseras, Cadena, Cassette, Neumáticos, Luces y reflectantes, con pautas de km/meses).
   - El mecánico marca cada componente como **Bien**, **Revisar pronto** o **Cambiar ahora**, agrega una nota opcional y ejecuta **Cerrar caso y generar código QR**.
9. **Aviso de retiro y `T9 · Confirmar retiro`**:
   - El ciclista recibe aviso por correo/WhatsApp con su código/QR de retiro (ej. `IB-20481-RETIRO`).
   - Al entregar la bicicleta, el taller ingresa o escanea el código en `T9` para invalidarlo y completar la entrega.
10. **Calificación del taller**: Invitación por correo tras el retiro para evaluar 5 dimensiones del 1 al 5 (**Puntualidad en la entrega**, **Tiempo de respuesta**, **Trabajo bien hecho**, **Amabilidad**, **Confianza en el mecánico**) + comentario opcional (máx. 200 caracteres).

*(Nota: Existe además la fila **`C1–C5` (Propuesta de Claude)** que estandariza visualmente las pantallas de cierre de servicio, aviso de retiro, confirmación de retiro, invitación a calificar y calificación siguiendo el patrón `T7-N3`.)*

---

## 4. Modelo de datos y catálogos preliminares

### Catálogos observados en el tablero
- **Tipos de bicicleta (`P4`, `R8`, `T4`):** Urbana, Ruta, MTB, Eléctrica, Triatlón, Gravel *(en `R1` falta Triatlón)*.
- **Marcas (`T4`, `R8`):** Specialized, Trek, Giant, Scott, Cannondale, Oxford, Otras.
- **Sistemas de frenos:** Mecánicos, Hidráulicos, No sé.
- **Sistemas de transmisión:** Mecánica, Electrónica, No lo sé.
- **Comunas iniciales:** Providencia, Ñuñoa, Las Condes, Santiago Centro, Vitacura, La Reina.
- **Servicios (requiere unificación — ver `M7`):**
  - *En buscador (`P1`/`P2`):* Mantención general, Frenos, Cambios y transmisión, Pinchazo o neumáticos, Revisión y diagnóstico, Suspensión.
  - *En taller (`T3`):* Mantención general, Cambio de neumático o cámara, Cambio de rueda, Centrado de rueda, Revisión de frenos, Purga de frenos hidráulicos, Ajuste de cambios, Cambio de cadena, Servicio de suspensión (+ servicio personalizado).

---

## 5. Hallazgos UX/UI, quiebres y prioridades

El tablero documenta explícitamente una auditoría de lo construido para orientar el desarrollo antes de implementar:

### Prioridad ALTA — Resolver primero
- **`A1` · Cierre de servicio en el taller:** Conectar el registro de piezas cambiadas y estado/desgaste hecho por el mecánico (`T8`/`C1`) como fuente real de datos para `R7`, `R9`, `PF4`, `PF5` o `C6`.
- **`A2` · Filtro por tipo de bici funcional:** En `P5`, filtrar y mostrar compatibilidad real cruzando la bicicleta ingresada en `P4`/perfil con lo configurado por el taller en `T4`.
- **`A3` / `Q12` · Unificar sistema de cuenta del cliente:** Decidir entre `R5–R9` (menú superior), `PF1–PF5` (menú lateral) o `C6` (pestañas), evitando duplicar flujos.
- **`A4` · Tipo de bici faltante en perfil nuevo:** Agregar el campo *Tipo de bicicleta* en `PF2`/`PF5` (indispensable para activar el filtro `A2`).
- **`A5` · Gestión de reservas en flujo `R`:** Asegurar que el usuario registrado pueda ver, re-agendar y cancelar reservas (actualmente solo existe en `PF3` / `C6`).
- **`A6` · Alinear catálogo de tipos de bici:** Incluir *Triatlón* en `R1` (o unificar el catálogo único de 6 tipos en toda la app).

### Prioridad MEDIA — Siguiente iteración / Consistencia de flujo
- **`M1` · Propagar la bicicleta seleccionada hasta `P7`:** Evitar datos fijos en el check-in (`P7`) y respetar lo elegido en `P4` o en el perfil.
- **`M2` · Políticas de pago y trabajo adicional:** Definir en `P8` las 3 reglas pendientes y diseñar el flujo de aprobación cuando el taller detecte trabajo adicional durante el servicio.
- **`M3` · Unificar criterio de desgaste:** Estandarizar una sola escala y umbrales (actualmente conviven tabla `90/70` en `R7`, barras `75/50` en `PF5` e insignia resumen en `R6`).
- **`M4` · Eliminar historial duplicado:** Unificar `R9` y `PF4`.
- **`M5` / `Q13` · Estandarizar baja de bicicletas:** Elegir un solo patrón entre confirmación (`R6`), borrado directo (`R8`) o *Archivar con deshacer* (`PF5` — sugerido para preservar historial).
- **`M6` · Fricción de registro vs. invitado:** Reducir la penalización de tener que verificar el correo (`R2–R4`) antes de continuar una reserva activa (`Q3` propone retornar directo a `P5` conservando servicio y comuna buscados).
- **`M7` · Unificar catálogo de servicios:** Hacer coincidir las categorías del buscador (`P1/P2`) con los servicios configurables del taller (`T3`).

### Prioridad BAJA — Pulido y mejoras
- **`B1` · Medios de pago:** Evaluar si se habilita pago presencial en el taller además de tarjeta en línea (`P8`).
- **`B2` · Anticipación mínima en agenda (`T6`):** Definir con cuánta anticipación mínima se puede reservar o bloquear un día.
- **`B3` · Etiquetas de prototipo (`Q20`):** Retirar leyendas y vistas de ejemplo (como el correo simulado en `R2` o el texto *"Fin del flujo"* en `P9`) en la versión productiva.
- **`B4` · Conexión de reputación:** Vincular la calificación en 5 dimensiones tras el retiro con el puntaje público mostrado en `P2`/`P5`.

### Páginas y quiebres específicos pendientes de incorporar (`Q1–Q21`)
- **`Q5` · Recuperar contraseña:** Flujo de envío de enlace y restablecimiento desde `R4` y `PF1`.
- **`Q6` · Términos y condiciones:** Vista/modal accesible desde `P8` sin perder la reserva en curso.
- **`Q8` · Mi reserva (invitado):** Página accesible vía enlace en el correo de confirmación (`P9`) para permitir re-agendar (1 vez), cancelar o convertir los datos en cuenta registrada.
- **`Q10` · Buscador para usuario con sesión:** Paso previo a `P5` prellenado con servicio, bici guardada y comuna del último uso (reemplaza a `P4` cuando hay sesión iniciada).
- **Otros ajustes de navegación (`Q1, Q7, Q9, Q11, Q14–Q19`):** Corregir botón *Ingresar* en `P2` para ir a `R4` y volver a `P5`; mostrar encabezado de sesión iniciada en `P1/P5–P8` (`Q9`); confirmar antes de salir del flujo de reserva al hacer clic en el logo (`Q18`); abrir formulario de nueva bici en la misma página (`Q14`); unificar comportamiento de *Volver a agendar* hacia `P6` (`Q15`); y definir si se mantiene la integración con **Strava** / ingreso de km (`Q17`).

---

## 6. Stack tecnológico y arquitectura para el MVP

- **Frontend y Backend (BFF):** **Next.js (App Router)** desplegado en **Vercel** (un solo proyecto sirviendo el buscador público con SSR/ISR para SEO local, el área privada del ciclista, el portal de talleres `/talleres` y el panel mínimo `/admin`).
- **Base de datos, Auth y Archivos:** **Supabase**
  - **PostgreSQL** con transacciones/funciones SQL para evitar dobles reservas y controlar el límite de 1 re-agendamiento.
  - **Supabase Auth + Row Level Security (RLS)** para roles (`ciclista`, `taller`, `admin`), verificación de correo y recuperación de contraseña (`Q5`).
  - **Supabase Storage** para fotografías de talleres (`T2`) y bicicletas.
- **Servicios complementarios necesarios:**
  - **Pagos en Chile (CLP):** **Mercado Pago (Split directo)** integrado vía Route Handlers (vinculación OAuth de talleres en onboarding y callbacks/webhooks idempotentes validados en servidor).
  - **Acceso de invitados (`Q8`):** Token seguro único asociado a la reserva en PostgreSQL, validado en servidor desde el enlace del correo.
  - **Notificaciones:** **Resend** para correo transaccional + **WhatsApp Business API** para confirmaciones, aviso de retiro con QR (`T8`) e invitación a calificar.
  - **Código QR (`T8–T9`):** Generación de QR en web y lectura mediante cámara del navegador en el taller + ingreso manual del código (`IB-XXXXX-RETIRO`) como respaldo.
  - **Tareas programadas:** **Vercel Cron** o **Supabase `pg_cron`** para recordatorios y vencimientos.

---

## 7. Definiciones recomendadas y optimizaciones del flujo (MVP)

### 7.1. Resolución de decisiones abiertas del tablero

1. **Cuenta del ciclista unificada (`A3` / `Q12` / `A4` / `A5`):**
   - Descartar las vistas duplicadas `R6–R9`.
   - Consolidar en **2 superficies** pensadas *mobile-first*:
     - **Inicio autenticado (`R5` + `Q10`):** Buscador prellenado (*Servicio*, *Bici guardada*, *Comuna*) + tarjeta destacada de próxima reserva o alerta urgente de componente.
     - **Mi perfil en 4 pestañas (`C6` + contenido de `PF1–PF5`):** *Mis reservas* (re-agendar 1 vez, cancelar, QR de retiro), *Mis bicicletas* (incluyendo **Tipo de bici** obligatorio para resolver `A4`, alta/edición en modal en la misma vista para `Q14`, y **Archivar** en vez de eliminar para `M5`/`Q13`), *Historial* y *Mis datos* (con canal de aviso preferido).
   - **Registro único sin fricción (`Q4`, `M6`, `Q3`):** Formulario corto de 4 datos (`P3`), permitiendo continuar directo a la reserva sin bloquear el avance por verificación de correo (verificación en segundo plano con enlace vigente 24 h).

2. **Catálogo único de tipos de bici (`A6`) y servicios (`M7`):**
   - **Tipos de bici (6 valores únicos en toda la app):** `Urbana`, `Ruta`, `MTB`, `Gravel`, `Eléctrica`, `Triatlón`.
   - **Servicios en catálogo cerrado 1:1 entre `P1` y `T3`:** Reemplazar la discrepancia entre categorías genéricas (`P1`) y servicios específicos (`T3`) por ~10 servicios concretos agrupados visualmente por categoría (ej. *Mantención:* Mantención general, Revisión y diagnóstico; *Frenos:* Revisión de frenos, Purga de frenos hidráulicos; *Transmisión:* Ajuste de cambios, Cambio de cadena; *Ruedas:* Cambio de neumático o cámara, Centrado de rueda, Cambio de rueda; *Suspensión:* Servicio de suspensión). Reemplazar el campo libre *"Agregar otro servicio"* por *"Sugerir un servicio a icibici"*.
   - **Filtro real de compatibilidad (`A2`):** Filtrar talleres por `servicio + tipo de bici + frenos + transmisión`. Si el cliente marca *"No sé"* en frenos o transmisión, no restringir y avisar al taller (*"Por confirmar al recibir la bici"*).

3. **Reglas de negocio de pagos, agenda y trabajos adicionales (`P8`, `M2`, `T6`, `B1`, `B2`):**
   - **Modelo de cobro y rol del código QR (`T9`):** Se utilizará **Mercado Pago Split directo**, donde el pago se divide al momento de la reserva entre el taller e icibici (`marketplace_fee`), requiriendo vinculación OAuth del taller durante su configuración. El escaneo o ingreso del **código QR en `T9`** certifica la entrega segura de la bicicleta, habilita la evaluación verificada del taller y publica el informe de desgaste en el perfil del ciclista.
   - **Cancelación y re-agendamiento:** Re-agendamiento 1 vez sin costo hasta **24 h antes**; cancelación con reembolso 100% hasta **24 h antes** (menos de 24 h con cargo de retención por definir). Si el taller cancela/rechaza, reembolso 100% automático.
   - **Trabajos adicionales (`M2`):** Fuera de cobro in-app en el MVP. Regla explícita en `P8`: el taller solicita aprobación previa al cliente y cualquier trabajo o repuesto extra se paga directamente al retirar.
   - **Agenda (`T6` / `B2`):** Anticipación mínima configurable por taller (por defecto **12 horas**).
   - **Pago en taller (`B1`):** Fuera del MVP inicial para evitar ausentismo (*no-show*) y mantener trazabilidad de liquidaciones.

4. **Seguimiento de desgaste (`M3`, `Q17`, `A1`):**
   - **Fuente única en el MVP:** Diagnóstico físico del mecánico en `T8` + alertas automáticas por tiempo transcurrido según pauta del tipo de bici.
   - **Escala visual única de 3 estados:** **Bien** (verde), **Revisar pronto** (amarillo) y **Cambiar ahora** (rojo), mostrando fecha y taller de última revisión en lugar de porcentajes estimados sin odómetro.
   - **Strava y km manuales (`Q17`):** Se postergan a Fase 2 (dejando preparadas columnas opcionales en base de datos).

---

### 7.2. Consideraciones y mejoras sobre el flujo operativo

1. **Eliminar o suavizar el muro de precios (`P2 → P3 → P4 → P5`):** Fusionar `P2` y `P5` en una sola pantalla mostrando el precio fijo (o *"Desde $XX.XXX"*) y próxima hora desde el primer listado, pidiendo tipo de bici como filtro rápido y dejando los datos personales/cuenta para el paso previo al pago. Reduce el embudo de 9 a 6 pasos y evita rebote por registro forzado.
2. **Resolver contradicción entre pago inmediato (`P8–P9`) y aprobación manual del taller (`T7`):** Adoptar **confirmación instantánea al pagar** basada en los horarios y cupos que el taller configuró en `T6` (evitando rechazos posteriores a un cobro ya realizado y reembolsos lentos en tarjeta). `T7` opera como bandeja de citas confirmadas con reprogramación/cancelación excepcional.
3. **Capacidad de cupos (`T6`) y plazo estimado de entrega (`T3`):** Agregar en `T6` un límite de **máximo de bicicletas por día** y **cupos por bloque horario**, y en `T3` un **plazo estimado de entrega** por servicio (*Mismo día*, *24 h*, *48 h*), aclarando que la hora agendada en `P6` corresponde a la recepción de la bici.
4. **Estado intermedio "Bici recibida en taller" y *no-show*:** Sumar en `T7` la acción **"Marcar recibida"** (y **"No se presentó"**) para completar el ciclo de estados visible por el cliente: `Confirmada` → `En taller` → `Lista para retirar (QR)` → `Entregada`.
5. **Unificar escala de calificación (`B4`):** Alinear la calificación de 5 dimensiones (escala `1 a 5`) con el puntaje mostrado en las fichas de talleres (`P2/P5`, que en prototipo aparece como `9,2` sobre `10`), usando escala `1 a 5` consistente o una fórmula explícita de conversión.
6. **Flujo mínimo de aprobación de talleres (`T5`):** Incorporar una vista interna protegida (`/admin/talleres`) para aprobar o rechazar talleres inscritos antes de publicarlos en el buscador.

---

### 7.3. Flujo optimizado propuesto y corte de alcance

- **Ciclista:** `Inicio (Servicio + Comuna + Tipo de bici)` → `Lista de talleres (precio fijo + próxima hora)` → `Elegir fecha/hora` → `Datos de bici + cuenta rápida o invitado` → `Resumen + Pago` → `Confirmada` *(seguimiento: Confirmada → En taller → Lista con QR → Calificar)*.
- **Taller:** `Inscripción (T1–T5 + OAuth Mercado Pago)` → `Aprobación icibici (/admin)` → `Agenda con cupos (T6)` → `Reservas y recepción (T7)` → `Cerrar con pauta 3 estados + QR (T8)` → `Confirmar retiro QR (T9) y activar informe/calificación`.

| Módulo | Incluido en MVP | Fase 2 |
|---|---|---|
| **Cuenta y acceso** | Registro corto sin bloqueo · Perfil en 4 pestañas · Acceso invitado por token (`Q8`) · Recuperar clave (`Q5`) | Login social (Google, Strava) |
| **Catálogo y búsqueda** | 6 tipos de bici · ~10 servicios cerrados 1:1 · Filtro real `A2` · Listado unificado con precio fijo | Servicios personalizados / paquetes dinámicos |
| **Reservas y pagos** | Confirmación instantánea · Pago online (Mercado Pago Split) · Cupos en `T6` · Validación de retiro con QR (`T9`) | Cobro in-app de trabajos adicionales · Pago en taller |
| **Desgaste y reputación** | Pauta 3 estados desde `T8` + alertas por tiempo · Calificación 5 dimensiones (`1 a 5`) conectada a fichas | Integración Strava · Odómetro / km manuales |

---

## 8. Puntos comerciales/legales por cerrar antes de producción

1. **Condiciones de Mercado Pago Split:** Definir el porcentaje exacto de comisión de icibici (`marketplace_fee`) y confirmar con Mercado Pago Chile y asesoría contable el flujo de facturación de comisiones y manejo de reembolsos cuando un taller no tenga saldo disponible.
2. **Política legal de cancelación tardía (< 24 h) y *no-show*:** Definir porcentaje exacto de retención y redactar los **Términos y condiciones (`Q6`)**.
3. **Decisiones visuales ya cerradas (implementadas desde Fase 1):** Mostrar **precio fijo IVA incluido** y próxima hora desde el primer listado (fusión `P2`/`P5`) y usar escala única de calificación **1 a 5**.
