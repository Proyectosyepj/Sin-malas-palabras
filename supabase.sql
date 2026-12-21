-- =====================================================================
--  BASE DE DATOS para "Escribe una frase" (Supabase)
--  Cópialo completo en Supabase > SQL Editor > New query > Run.
--  Se puede volver a ejecutar sin romper nada.
--
--  Guarda SOLO: nombre de quien escribe y su comentario
--  (más la fecha, si ganó o perdió, cuántas groserías le atraparon y las reacciones).
--
--  Seguridad: la tabla NO se puede leer ni modificar directo con la llave pública.
--  La página solo usa las funciones de abajo:
--    ver_muro          -> lee el muro (oculta el nombre de las notas limpias)
--    publicar_nota     -> sube una nota limpia
--    anotar_fallo      -> sube "X no pudo hacerlo"
--    reaccionar        -> suma o quita una reacción (y anota el nombre de quien reaccionó)
--    ver_reacciones    -> lista de quién reaccionó a un comentario (solo con clave)
--    borrar_comentario -> borra un comentario SOLO con la clave correcta
--                         (la clave no está escrita en ningún lado, solo su huella cifrada)
--    registrar_visita  -> suma 1 al contador de visitas y devuelve el total
--    ver_visitas       -> lee el total de visitas
--    anotar_visitante / ver_visitantes -> nombres de quienes entran (ver_visitantes solo con clave)
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.comentarios (
  id         bigint generated always as identity primary key,
  nombre     text        not null check (char_length(nombre) between 1 and 20),
  texto      text                 check (texto is null or char_length(texto) between 1 and 600),
  ok         boolean     not null,                        -- true = nota publicada · false = "no pudo hacerlo"
  atrapadas  int         not null default 0 check (atrapadas between 0 and 999),
  reacciones jsonb       not null default '{}'::jsonb,    -- {"divierte": 3, "encanta": 1, ...}
  creado     timestamptz not null default now(),
  constraint nota_o_fallo check ((ok and texto is not null) or (not ok and texto is null))
);

create index if not exists comentarios_creado_idx on public.comentarios (creado desc);

-- Reto pendiente: si la persona cierra la pestaña, a los 3 minutos sale "no pudo hacerlo"
alter table public.comentarios add column if not exists token text;
alter table public.comentarios add column if not exists vence timestamptz;
create index if not exists comentarios_token_idx on public.comentarios (token) where token is not null;

-- Nadie entra directo a la tabla: solo a través de las funciones.
alter table public.comentarios enable row level security;
revoke all on public.comentarios from anon, authenticated;

-- ---------- LEER EL MURO ----------
create or replace function public.ver_muro(limite int default 50)
returns table (id bigint, nombre text, texto text, ok boolean, atrapadas int, reacciones jsonb, creado timestamptz)
language sql stable security definer set search_path = ''
as $$
  select c.id,
         case when c.ok then null else c.nombre end,   -- nota limpia: el nombre NO sale
         c.texto, c.ok, c.atrapadas, c.reacciones, c.creado
  from public.comentarios c
  where c.vence is null or c.vence < now()           -- los retos pendientes no se ven hasta que vencen
  order by c.creado desc
  limit least(greatest(coalesce(limite, 50), 1), 200);
$$;

-- ---------- SUBIR UNA NOTA LIMPIA ----------
create or replace function public.publicar_nota(p_nombre text, p_texto text, p_atrapadas int default 0)
returns bigint
language plpgsql security definer set search_path = ''
as $$
declare nuevo bigint;
begin
  -- freno contra spam: máximo 100 notas por minuto en toda la página
  -- (alcanza para que 20 o más personas terminen el reto al mismo tiempo)
  if (select count(*) from public.comentarios where creado > now() - interval '1 minute') >= 100 then
    raise exception 'Demasiadas notas seguidas, espera un momento';
  end if;
  insert into public.comentarios (nombre, texto, ok, atrapadas)
  values (left(trim(p_nombre), 20), left(trim(p_texto), 600), true, greatest(coalesce(p_atrapadas, 0), 0))
  returning id into nuevo;
  return nuevo;
end;
$$;

-- ---------- ANOTAR "X no pudo hacerlo" ----------
create or replace function public.anotar_fallo(p_nombre text, p_atrapadas int default 0)
returns bigint
language plpgsql security definer set search_path = ''
as $$
declare nuevo bigint;
begin
  -- mismo freno: máximo 100 notas por minuto en toda la página
  if (select count(*) from public.comentarios where creado > now() - interval '1 minute') >= 100 then
    raise exception 'Demasiadas notas seguidas, espera un momento';
  end if;
  insert into public.comentarios (nombre, texto, ok, atrapadas)
  values (left(trim(p_nombre), 20), null, false, greatest(coalesce(p_atrapadas, 0), 0))
  returning id into nuevo;
  return nuevo;
end;
$$;

-- ---------- REGISTRO DE QUIÉN REACCIONÓ ----------
-- Nadie lo lee directo: solo "ver_reacciones" lo devuelve, y únicamente con la clave correcta
-- (la clave no está escrita en ningún lado, solo su huella cifrada).
create table if not exists public.reacciones_quien (
  id          bigint generated always as identity primary key,
  comentario_id bigint not null references public.comentarios(id) on delete cascade,
  nombre      text   not null,
  emoji       text   not null,
  creado      timestamptz not null default now()
);
create index if not exists reacciones_quien_com_idx on public.reacciones_quien (comentario_id);
alter table public.reacciones_quien enable row level security;
revoke all on public.reacciones_quien from anon, authenticated;

-- ---------- REACCIONAR (+1 o -1) ----------
-- (se reemplaza la versión anterior: ahora también recibe el nombre de quien reacciona)
drop function if exists public.reaccionar(bigint, text, int);
create or replace function public.reaccionar(p_id bigint, p_emoji text, p_cambio int default 1, p_nombre text default null)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare r jsonb;
        quien text := coalesce(nullif(left(trim(coalesce(p_nombre, '')), 20), ''), '?');
begin
  if p_emoji not in ('divierte', 'encanta', 'like', 'asombra', 'triste', 'fuego', 'enoja', 'dislike') then
    raise exception 'Reacción no válida';
  end if;
  update public.comentarios
     set reacciones = jsonb_set(reacciones, array[p_emoji],
           to_jsonb(greatest(coalesce((reacciones ->> p_emoji)::int, 0) + case when p_cambio < 0 then -1 else 1 end, 0)))
   where id = p_id
  returning reacciones into r;
  if r is not null then
    if p_cambio < 0 then
      delete from public.reacciones_quien
       where id = (select q.id from public.reacciones_quien q
                    where q.comentario_id = p_id and q.emoji = p_emoji and q.nombre = quien
                    order by q.id desc limit 1);
    else
      insert into public.reacciones_quien (comentario_id, nombre, emoji) values (p_id, quien, p_emoji);
    end if;
  end if;
  return r;
end;
$$;

-- ---------- VER QUIÉN REACCIONÓ (solo con la clave) ----------
create or replace function public.ver_reacciones(p_id bigint, p_clave text)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare huella constant text := '$2a$10$cp4Snlrsab49HjKlkb6Jhu/7OjfKz4X77rVfIMVAqeoBKz16i7ZS.';
        r jsonb;
begin
  if p_clave is null or extensions.crypt(p_clave, huella) <> huella then
    return null;
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('n', q.nombre, 'e', q.emoji, 'f', q.creado) order by q.id), '[]'::jsonb)
    into r from public.reacciones_quien q where q.comentario_id = p_id;
  return r;
end;
$$;

-- ---------- BORRAR (solo con la clave) ----------
create or replace function public.borrar_comentario(p_id bigint, p_clave text)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare huella constant text := '$2a$10$.3FN5xKPcq/OmacvgqRJ0.OYPQL8knkSvz8zjGiFxwy2UQdkv1sea';
begin
  if p_clave is null or extensions.crypt(p_clave, huella) <> huella then
    return false;
  end if;
  delete from public.comentarios where id = p_id;
  return found;
end;
$$;

-- ---------- RETO PENDIENTE (se abre al mostrar las instrucciones de Noir) ----------
create or replace function public.iniciar_reto(p_nombre text, p_token text)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if p_token is null or char_length(p_token) < 16 then
    raise exception 'Token no válido';
  end if;
  if (select count(*) from public.comentarios where creado > now() - interval '1 minute') >= 100 then
    raise exception 'Demasiadas notas seguidas, espera un momento';
  end if;
  insert into public.comentarios (nombre, texto, ok, atrapadas, token, vence)
  values (left(trim(p_nombre), 20), null, false, 0, p_token, now() + interval '3 minutes');
end;
$$;

-- al presionar "¡Comenzar!": le da el tiempo del reloj (3 min + 20 s de margen)
create or replace function public.renovar_reto(p_token text)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  update public.comentarios
     set vence = now() + interval '3 minutes 20 seconds'
   where token = p_token and vence > now();
end;
$$;

-- publicó (p_fallo = false): se borra el pendiente · perdió o se retiró (true): queda como "no pudo"
create or replace function public.cerrar_reto(p_token text, p_fallo boolean, p_atrapadas int default 0)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if p_fallo then
    update public.comentarios
       set vence = null, token = null, creado = now(),
           atrapadas = least(greatest(coalesce(p_atrapadas, 0), 0), 999)
     where token = p_token;
  else
    delete from public.comentarios where token = p_token;
  end if;
end;
$$;

-- Permisos: la página (llave pública) solo puede usar estas funciones.
revoke all on function public.ver_muro(int)                         from public;
revoke all on function public.publicar_nota(text, text, int)        from public;
revoke all on function public.anotar_fallo(text, int)               from public;
revoke all on function public.reaccionar(bigint, text, int, text)   from public;
revoke all on function public.ver_reacciones(bigint, text)          from public;
revoke all on function public.borrar_comentario(bigint, text)       from public;
grant execute on function public.ver_muro(int)                      to anon, authenticated;
grant execute on function public.publicar_nota(text, text, int)     to anon, authenticated;
grant execute on function public.anotar_fallo(text, int)            to anon, authenticated;
grant execute on function public.reaccionar(bigint, text, int, text) to anon, authenticated;
grant execute on function public.ver_reacciones(bigint, text)       to anon, authenticated;
grant execute on function public.borrar_comentario(bigint, text)    to anon, authenticated;
revoke all on function public.iniciar_reto(text, text)              from public;
revoke all on function public.renovar_reto(text)                    from public;
revoke all on function public.cerrar_reto(text, boolean, int)       from public;
grant execute on function public.iniciar_reto(text, text)           to anon, authenticated;
grant execute on function public.renovar_reto(text)                 to anon, authenticated;
grant execute on function public.cerrar_reto(text, boolean, int)    to anon, authenticated;

-- ---------- CONTADOR DE VISITAS ----------
-- Una sola fila con el total. Cada vez que alguien entra a la página se suma 1
-- (aunque sea la misma persona o el mismo dispositivo).
create table if not exists public.visitas (
  id    int    primary key default 1 check (id = 1),
  total bigint not null default 0
);
insert into public.visitas (id, total) values (1, 0) on conflict (id) do nothing;
alter table public.visitas enable row level security;
revoke all on public.visitas from anon, authenticated;

create or replace function public.registrar_visita()
returns bigint
language plpgsql security definer set search_path = ''
as $$
declare n bigint;
begin
  update public.visitas set total = total + 1 where id = 1 returning total into n;
  return n;
end;
$$;

create or replace function public.ver_visitas()
returns bigint
language sql stable security definer set search_path = ''
as $$
  select total from public.visitas where id = 1;
$$;

revoke all on function public.registrar_visita() from public;
revoke all on function public.ver_visitas()      from public;
grant execute on function public.registrar_visita() to anon, authenticated;
grant execute on function public.ver_visitas()      to anon, authenticated;

-- ---------- NOMBRES EN LA TABLA DE VISITAS ----------
-- Se guardan dentro de la misma tabla "visitas" (columna "nombres": lista con los 2000 más recientes, el más nuevo primero).
-- Nadie la lee directo: solo "ver_visitantes" la devuelve, y únicamente con la clave correcta
-- (la clave no está escrita en ningún lado, solo su huella cifrada).
alter table public.visitas add column if not exists nombres jsonb not null default '[]'::jsonb;

create or replace function public.anotar_visitante(p_nombre text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare n text := left(trim(coalesce(p_nombre, '')), 20);
begin
  if n = '' then return; end if;
  update public.visitas
     set nombres = (
       select coalesce(jsonb_agg(x.e order by x.o), '[]'::jsonb)
         from jsonb_array_elements(jsonb_build_array(jsonb_build_object('n', n, 'f', now())) || public.visitas.nombres)
              with ordinality as x(e, o)
        where x.o <= 2000)
   where id = 1;
end;
$$;

create or replace function public.ver_visitantes(p_clave text)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare huella constant text := '$2a$10$5WFJPCa1efHQDfP.YGrIresEtu8iZygRGvSTrjteaBhvVeAl1BZku';
        r jsonb;
begin
  if p_clave is null or extensions.crypt(p_clave, huella) <> huella then
    return null;
  end if;
  select nombres into r from public.visitas where id = 1;
  return r;
end;
$$;

revoke all on function public.anotar_visitante(text) from public;
revoke all on function public.ver_visitantes(text)   from public;
grant execute on function public.anotar_visitante(text) to anon, authenticated;
grant execute on function public.ver_visitantes(text)   to anon, authenticated;