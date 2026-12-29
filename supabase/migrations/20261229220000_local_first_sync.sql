create schema if not exists backup;
create table backup.workouts_20261229 as table public.workouts;
create table backup.workout_sets_20261229 as table public.workout_sets;
revoke all on schema backup from public, anon, authenticated;

delete from public.workout_sets s
using (
  select id,
         row_number() over (
           partition by workout_id, exercise_id, set_number
           order by
             (weight_kg is not null and reps is not null) desc,
             length(coalesce(reps::text, '')) desc,
             id desc
         ) as rank
  from public.workout_sets
) ranked
where ranked.id = s.id and ranked.rank > 1;

update public.workouts w
set date = logged.local_date
from (
  select workout_id,
         mode() within group (
           order by ((created_at at time zone 'America/Los_Angeles') - interval '4 hours')::date
         ) as local_date
  from public.workout_sets
  group by workout_id
) logged
where logged.workout_id = w.id
  and logged.local_date = w.date - 1
  and w.date = (w.created_at at time zone 'UTC')::date;

drop index public.workouts_date_idx;
create unique index workouts_date_key on public.workouts (date);
drop index public.workout_sets_workout_idx;
create unique index workout_sets_natural_key on public.workout_sets (workout_id, exercise_id, set_number);
create unique index cardio_log_date_type_key on public.cardio_log (date, type);

alter table public.exercises
  add column unit text not null default 'reps' check (unit in ('reps', 'sec', 'min', 'm')),
  add column bodyweight boolean not null default false;
update public.exercises set unit = 'sec' where category = 'core' or name like '%stretch';
update public.exercises set unit = 'm' where category = 'carry';
update public.exercises set bodyweight = true where name like '%plank';

alter table public.templates
  add column weekday int check (weekday between 1 and 7),
  add column focus text not null default 'upper' check (focus in ('full', 'lower', 'upper', 'light', 'sport')),
  add column starts_on date,
  add column note text;
update public.templates t
set weekday = v.weekday, focus = v.focus
from (values
  ('Lower A', 1, 'lower'),
  ('Upper A', 2, 'upper'),
  ('Accessory', 3, 'light'),
  ('Lower B', 4, 'lower'),
  ('Upper B', 5, 'upper')
) as v(name, weekday, focus)
where t.name = v.name;

alter table public.template_items add column superset text;
update public.template_items ti
set superset = v.superset
from (values
  ('Preacher curl', 'A'),
  ('Triceps rope pressdown', 'A'),
  ('Incline dumbbell curl', 'B'),
  ('Overhead triceps extension', 'B'),
  ('Cable lateral raise', 'C'),
  ('Rear-delt fly', 'C'),
  ('Wrist curl', 'D'),
  ('Reverse wrist curl', 'D')
) as v(exercise_name, superset)
join public.exercises e on e.name = v.exercise_name
where ti.exercise_id = e.id
  and ti.template_id = (select id from public.templates where name = 'Accessory');

update public.template_items
set notes = regexp_replace(notes, '\s*Superset [A-E][^.]*\.', '')
where template_id = (select id from public.templates where name = 'Accessory');

update public.templates
set warmup = regexp_replace(warmup, 'Run the five supersets.*$', 'Paired exercises are supersets: alternate between them. About 35 min in total.')
where name = 'Accessory';

update public.template_items ti
set target_reps_min = v.lo, target_reps_max = v.hi, notes = v.notes
from (values
  ('Plank', 30, 60, 'Brace hard.'),
  ('Side plank', 30, 45, 'Core and hip stability.'),
  ('Farmer carry', 20, 40, 'Grip, traps, core, functional strength.')
) as v(exercise_name, lo, hi, notes)
join public.exercises e on e.name = v.exercise_name
where ti.exercise_id = e.id;

create table public.sync_marks (key text primary key, at bigint not null);
alter table public.sync_marks enable row level security;

create table public.sign_in_attempts (client text not null, at timestamptz not null default now());
alter table public.sign_in_attempts enable row level security;
revoke all on public.sync_marks, public.sign_in_attempts from anon, authenticated;
grant select, insert, update, delete on public.sync_marks, public.sign_in_attempts to service_role;

create function public.count_sign_in(client text)
returns int
language sql
security invoker
set search_path = ''
as $$
  delete from public.sign_in_attempts a where a.at < now() - interval '15 minutes';
  insert into public.sign_in_attempts (client) values (count_sign_in.client);
  select count(*)::int from public.sign_in_attempts a where a.client = count_sign_in.client;
$$;

revoke all on function public.count_sign_in(text) from public, anon, authenticated;
grant execute on function public.count_sign_in(text) to service_role;

create function public.sync(ops jsonb default '[]'::jsonb)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  op jsonb;
  op_index int := -1;
  op_date date;
  op_workout bigint;
  rejected jsonb := '[]'::jsonb;
begin
  perform pg_advisory_xact_lock(20261229);

  for op in select value from jsonb_array_elements(ops) with ordinality order by ordinality loop
    op_index := op_index + 1;
    begin
      op_date := (op ->> 'date')::date;
      if op_date is null then
        raise exception 'Missing date';
      end if;

      insert into public.sync_marks as mark (key, at)
      values (concat_ws('/', op ->> 'kind', op_date, op ->> 'exercise', op ->> 'type'), (op ->> 'at')::bigint)
      on conflict (key) do update set at = excluded.at where mark.at <= excluded.at;
      continue when not found;

      case op ->> 'kind'
        when 'workout' then
          insert into public.workouts (date, template_id, warmup_done)
          values (op_date, (op ->> 'template')::bigint, (op ->> 'warmup')::boolean)
          on conflict (date) do update
            set template_id = excluded.template_id, warmup_done = excluded.warmup_done;

        when 'sets' then
          insert into public.workouts (date, template_id)
          values (op_date, (op ->> 'template')::bigint)
          on conflict (date) do nothing;
          select id into strict op_workout from public.workouts where date = op_date;
          insert into public.workout_sets (workout_id, exercise_id, set_number, weight_kg, reps)
          select op_workout, (op ->> 'exercise')::bigint, position, (pair ->> 0)::numeric, (pair ->> 1)::int
          from jsonb_array_elements(op -> 'sets') with ordinality as entry(pair, position)
          on conflict (workout_id, exercise_id, set_number) do update
            set weight_kg = excluded.weight_kg, reps = excluded.reps;
          delete from public.workout_sets
          where workout_id = op_workout
            and exercise_id = (op ->> 'exercise')::bigint
            and set_number > jsonb_array_length(op -> 'sets');

        when 'weight' then
          insert into public.body_weight (date, weight_kg)
          values (op_date, (op ->> 'kg')::numeric)
          on conflict (date) do update set weight_kg = excluded.weight_kg;

        when 'protein' then
          insert into public.nutrition_log (date, protein_g)
          values (op_date, (op ->> 'grams')::int)
          on conflict (date) do update set protein_g = excluded.protein_g;

        when 'cardio' then
          delete from public.cardio_log where date = op_date and type = op ->> 'type';
          if (op ->> 'minutes')::int > 0 then
            insert into public.cardio_log (date, type, duration_min)
            values (op_date, op ->> 'type', (op ->> 'minutes')::int);
          end if;

        else
          raise exception 'Unknown change: %', op ->> 'kind';
      end case;
    exception when others then
      rejected := rejected || jsonb_build_object('index', op_index, 'message', sqlerrm);
    end;
  end loop;

  return jsonb_build_object(
    'rejected', rejected,
    'state', jsonb_build_object(
      'exercises', (
        select coalesce(jsonb_agg(jsonb_build_object(
          'id', id, 'name', name, 'category', category, 'unit', unit, 'perSide', not bilateral, 'bodyweight', bodyweight
        ) order by name), '[]'::jsonb)
        from public.exercises
        where category not in ('cardio', 'mobility')
          or id in (select exercise_id from public.template_items)
      ),
      'templates', (
        select coalesce(jsonb_agg(jsonb_build_object(
          'id', t.id, 'name', t.name, 'weekday', t.weekday, 'focus', t.focus, 'warmup', t.warmup,
          'startsOn', t.starts_on, 'note', t.note,
          'items', (
            select coalesce(jsonb_agg(jsonb_build_object(
              'exercise', ti.exercise_id, 'sets', ti.target_sets,
              'min', ti.target_reps_min, 'max', ti.target_reps_max,
              'note', ti.notes, 'superset', ti.superset
            ) order by ti.position), '[]'::jsonb)
            from public.template_items ti
            where ti.template_id = t.id
          )
        ) order by t.weekday, t.id), '[]'::jsonb)
        from public.templates t
      ),
      'days', (
        select coalesce(jsonb_agg(jsonb_build_object(
          'date', w.date, 'template', w.template_id, 'warmup', w.warmup_done,
          'lifts', (
            select coalesce(jsonb_agg(jsonb_build_object('exercise', lift.exercise_id, 'sets', lift.sets) order by lift.first_id), '[]'::jsonb)
            from (
              select s.exercise_id, min(s.id) as first_id,
                     jsonb_agg(jsonb_build_array(s.weight_kg, s.reps) order by s.set_number) as sets
              from public.workout_sets s
              where s.workout_id = w.id
              group by s.exercise_id
            ) lift
          )
        ) order by w.date), '[]'::jsonb)
        from public.workouts w
      ),
      'weights', (
        select coalesce(jsonb_agg(jsonb_build_object('date', date, 'kg', weight_kg) order by date), '[]'::jsonb)
        from public.body_weight
      ),
      'protein', (
        select coalesce(jsonb_agg(jsonb_build_object('date', date, 'grams', protein_g) order by date), '[]'::jsonb)
        from public.nutrition_log
      ),
      'cardio', (
        select coalesce(jsonb_agg(jsonb_build_object('date', date, 'type', type, 'minutes', duration_min) order by date, id), '[]'::jsonb)
        from public.cardio_log
      )
    )
  );
end;
$$;

revoke all on function public.sync(jsonb) from public, anon, authenticated;
grant execute on function public.sync(jsonb) to service_role;
