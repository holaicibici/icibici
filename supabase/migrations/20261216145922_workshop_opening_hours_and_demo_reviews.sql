-- Add opening_hours jsonb to workshops and seed demo verified reviews for seeded workshops

alter table public.workshops
  add column if not exists opening_hours jsonb not null default '{
    "1": {"open": "09:30", "close": "19:00"},
    "2": {"open": "09:30", "close": "19:00"},
    "3": {"open": "09:30", "close": "19:00"},
    "4": {"open": "09:30", "close": "19:00"},
    "5": {"open": "09:30", "close": "19:00"},
    "6": {"open": "09:30", "close": "14:00"},
    "7": null
  }'::jsonb;

-- Varied realistic opening hours for seeded workshops
update public.workshops
set opening_hours = '{
  "1": {"open": "09:30", "close": "19:00"},
  "2": {"open": "09:30", "close": "19:00"},
  "3": {"open": "09:30", "close": "19:00"},
  "4": {"open": "09:30", "close": "19:00"},
  "5": {"open": "09:30", "close": "19:00"},
  "6": {"open": "10:00", "close": "14:30"},
  "7": null
}'::jsonb
where slug = 'taller-los-leones';

update public.workshops
set opening_hours = '{
  "1": {"open": "10:00", "close": "19:30"},
  "2": {"open": "10:00", "close": "19:30"},
  "3": {"open": "10:00", "close": "19:30"},
  "4": {"open": "10:00", "close": "19:30"},
  "5": {"open": "10:00", "close": "19:30"},
  "6": {"open": "10:00", "close": "15:00"},
  "7": null
}'::jsonb
where slug = 'ciclo-nunoa-pro';

update public.workshops
set opening_hours = '{
  "1": {"open": "09:00", "close": "19:00"},
  "2": {"open": "09:00", "close": "19:00"},
  "3": {"open": "09:00", "close": "19:00"},
  "4": {"open": "09:00", "close": "19:00"},
  "5": {"open": "09:00", "close": "18:30"},
  "6": {"open": "09:30", "close": "14:00"},
  "7": null
}'::jsonb
where slug = 'taller-cordillera-bikes';

update public.workshops
set opening_hours = '{
  "1": {"open": "08:30", "close": "19:30"},
  "2": {"open": "08:30", "close": "19:30"},
  "3": {"open": "08:30", "close": "19:30"},
  "4": {"open": "08:30", "close": "19:30"},
  "5": {"open": "08:30", "close": "19:30"},
  "6": {"open": "09:00", "close": "16:00"},
  "7": null
}'::jsonb
where slug = 'bicicentro-taller';

update public.workshops
set opening_hours = '{
  "1": null,
  "2": {"open": "09:30", "close": "19:00"},
  "3": {"open": "09:30", "close": "19:00"},
  "4": {"open": "09:30", "close": "19:00"},
  "5": {"open": "09:30", "close": "19:00"},
  "6": {"open": "09:30", "close": "14:30"},
  "7": null
}'::jsonb
where slug = 'vitacura-velo-service';

update public.workshops
set opening_hours = '{
  "1": {"open": "09:30", "close": "19:00"},
  "2": {"open": "09:30", "close": "19:00"},
  "3": {"open": "09:30", "close": "19:00"},
  "4": {"open": "09:30", "close": "19:00"},
  "5": {"open": "09:30", "close": "19:00"},
  "6": {"open": "09:00", "close": "15:00"},
  "7": {"open": "10:00", "close": "14:00"}
}'::jsonb
where slug = 'pedal-la-reina';

-- Allow historical/seeded verified reviews without requiring a synthetic booking row
alter table public.workshop_reviews
  alter column booking_id drop not null;

-- Partial index for fast public listing of visible workshop reviews
create index if not exists workshop_reviews_public_lookup_idx
  on public.workshop_reviews (workshop_id, created_at desc)
  where is_hidden = false;

-- Seed realistic verified reviews for each demo workshop (idempotent)
insert into public.workshop_reviews (
  booking_id,
  workshop_id,
  user_id,
  reviewer_name,
  punctuality,
  response_time,
  work_quality,
  kindness,
  trust,
  overall_rating,
  comment,
  created_at
)
select
  null,
  w.id,
  null,
  r.reviewer_name,
  r.punctuality,
  r.response_time,
  r.work_quality,
  r.kindness,
  r.trust,
  round((r.punctuality + r.response_time + r.work_quality + r.kindness + r.trust) / 5.0, 2),
  r.comment,
  now() - (r.days_ago || ' days')::interval
from public.workshops w
join (
  values
    -- Taller Los Leones
    ('taller-los-leones', 'Matías Rojas', 5, 5, 5, 5, 5, 'Dejé mi bici de ruta para mantención general y quedó silenciosa como nueva. Cumplieron exacto con la hora de entrega.', 4),
    ('taller-los-leones', 'Camila Fuentes', 5, 4, 5, 5, 5, 'Me mostraron la ficha de desgaste de la cadena y me preguntaron antes de cambiar pastillas. Muy transparentes.', 11),
    ('taller-los-leones', 'Sebastián Lagos', 4, 5, 5, 5, 5, 'Excelente ajuste en transmisión electrónica Di2. El retiro con QR fue rápido y sin esperas.', 22),
    ('taller-los-leones', 'Antonia Valdés', 5, 5, 4, 5, 5, 'Buen trato y precio fijo tal como decía la reserva. Volvería sin dudarlo.', 39),

    -- Ciclo Ñuñoa Pro
    ('ciclo-nunoa-pro', 'Francisca Morales', 5, 5, 5, 5, 5, 'Me salvaron el mismo día con un centrado de rueda y cambio de cámara. Súper buena disposición.', 3),
    ('ciclo-nunoa-pro', 'Diego Contreras', 4, 5, 5, 5, 5, 'Taller de barrio muy confiable. Revisaron frenos y transmisión de mi gravel y quedó impecable.', 15),
    ('ciclo-nunoa-pro', 'Valentina Silva', 5, 4, 5, 4, 5, 'Explican claro qué necesita la bici sin inventar arreglos extra. Muy buena experiencia.', 31),
    ('ciclo-nunoa-pro', 'Tomás Herrera', 4, 4, 4, 5, 4, 'Buena atención en Ñuñoa y precio justo. Se demoraron un poquito más en responder un adicional, pero todo bien.', 48),

    -- Taller Cordillera Bikes
    ('taller-cordillera-bikes', 'Ignacio Bustos', 5, 5, 5, 5, 5, 'Nivel técnico altísimo. Purgaron los frenos hidráulicos y dejaron la horquilla impecable antes de carrera.', 5),
    ('taller-cordillera-bikes', 'Paula Araya', 5, 5, 5, 5, 5, 'La pauta por componente que envían al terminar te da mucha tranquilidad. Se nota el cuidado en cada detalle.', 14),
    ('taller-cordillera-bikes', 'Cristóbal Muñoz', 5, 4, 5, 5, 5, 'Muy ordenados para agendar y entregar. Mi bicicleta de triatlón quedó lista en 24 horas.', 28),
    ('taller-cordillera-bikes', 'Javiera Pizarro', 5, 5, 5, 4, 5, 'Excelente trabajo en ajuste de cambios SRAM AXS. Todo validado al retirar con el código.', 44),

    -- BiciCentro Taller
    ('bicicentro-taller', 'Felipe Castro', 5, 5, 4, 5, 5, 'Súper ágiles para bici urbana de uso diario. En la tarde ya la tenía lista y con frenos regulados.', 2),
    ('bicicentro-taller', 'Lorena Guzmán', 4, 5, 5, 5, 4, 'Me cambiaron neumático y centraron la rueda en el día. Precio transparente y buena onda.', 18),
    ('bicicentro-taller', 'Bastián Navarro', 4, 4, 4, 5, 4, 'Buen servicio en el centro, práctico para pasar después de la oficina. Recomendado.', 34),
    ('bicicentro-taller', 'Carolina Reyes', 3, 4, 5, 4, 5, 'El trabajo en la transmisión quedó excelente; solo hubo un pequeño atraso en la entrega por alta demanda.', 53),

    -- Vitacura Velo Service
    ('vitacura-velo-service', 'Andrés Echeverría', 5, 5, 5, 5, 5, 'Atención de primer nivel para bicicletas de ruta. Se nota la precisión del torque y limpieza.', 6),
    ('vitacura-velo-service', 'Trinidad Vial', 5, 5, 5, 5, 5, 'Impecable el diagnóstico previo y la comunicación por plataforma. Muy confiables.', 19),
    ('vitacura-velo-service', 'Joaquín Larraín', 5, 4, 5, 5, 5, 'Dejaron los frenos hidráulicos sin nada de roce y la cinta del manubrio perfecta.', 37),

    -- Pedal La Reina
    ('pedal-la-reina', 'Nicolás Sepúlveda', 5, 5, 5, 5, 5, 'Secos en suspensión y MTB. Ideal que abran el domingo temprano para retirar antes de subir al cerro.', 4),
    ('pedal-la-reina', 'Daniela Cornejo', 5, 4, 5, 5, 5, 'Mantención completa de horquilla y transmisión 1x12. Me avisaron con el QR apenas estuvo lista.', 16),
    ('pedal-la-reina', 'Gabriel Carrasco', 4, 5, 5, 5, 5, 'Muy honestos con el estado de las pastillas y la cadena. Precio fijo sin sorpresas.', 29),
    ('pedal-la-reina', 'Sofía Miranda', 5, 5, 4, 5, 5, 'Excelente trato y rapidez en La Reina. Quedó lista para el fin de semana.', 51)
) as r(workshop_slug, reviewer_name, punctuality, response_time, work_quality, kindness, trust, comment, days_ago)
  on w.slug = r.workshop_slug
where not exists (
  select 1
  from public.workshop_reviews existing
  where existing.workshop_id = w.id
);

-- Keep rating_avg and review_count in sync with visible reviews
update public.workshops w
set
  rating_avg = stats.avg_rating,
  review_count = stats.total_reviews
from (
  select
    workshop_id,
    round(avg(overall_rating)::numeric, 2) as avg_rating,
    count(*)::integer as total_reviews
  from public.workshop_reviews
  where is_hidden = false
  group by workshop_id
) stats
where w.id = stats.workshop_id;
