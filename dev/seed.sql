create temp table seed_clock as
select ((now() at time zone 'America/Los_Angeles') - interval '4 hours')::date as today;

create temp table seed_loads (exercise, start_lb, step_lb) as
values
  ('Broad jumps', 0, 0),
  ('Barbell bench press', 105, 5),
  ('Leg press', 180, 20),
  ('Pull-ups', 0, 0),
  ('Seated leg curl', 80, 5),
  ('Standing calf raise', 90, 10),
  ('Cable lateral raise', 10, 0),
  ('Reverse pec deck', 50, 5),
  ('Incline treadmill walk or cycling', 0, 0),
  ('Knee-to-wall ankle mobility', 0, 0),
  ('Tibialis raises', 20, 5),
  ('Bird dogs', 0, 0),
  ('Side plank', 0, 0),
  ('Machine abdominal crunch', 60, 10),
  ('Wrist curls', 25, 5),
  ('Reverse wrist curls', 15, 0),
  ('Lateral bounds', 0, 0),
  ('Supported split squat', 25, 5),
  ('Chest-supported machine row', 70, 5),
  ('Light paused bench press', 85, 5),
  ('Glute-drive machine', 120, 10),
  ('Seated calf raise', 70, 10),
  ('Preacher curl', 45, 5),
  ('Rope triceps pressdown', 40, 5),
  ('Incline dumbbell press', 35, 5),
  ('Seated cable row', 80, 5),
  ('Lat pulldown', 90, 5),
  ('Machine shoulder press', 50, 5),
  ('Hammer curl', 20, 5),
  ('Overhead cable triceps extension', 35, 5);

update public.templates set starts_on = '2026-01-01' where weekday is not null;

create temp table seed_sessions as
select d.day::date as date, (d.day::date - (today - 42)) / 7 as week, t.id as template_id
from seed_clock
cross join generate_series(today - 42, today - 1, interval '1 day') as d(day)
join public.templates t on t.weekday = extract(isodow from d.day)
where t.focus <> 'sport' and ((d.day::date - (today - 42)) / 7, t.name) not in ((1, 'Full Body B'), (4, 'Upper-body emphasis'));

insert into public.workouts (date, template_id)
select date, template_id
from seed_sessions
order by date;

insert into public.workout_sets (workout_id, exercise_id, set_number, weight_kg, reps)
select w.id, ti.exercise_id, n, l.start_lb + l.step_lb * (s.week / 2),
       greatest(ti.target_reps_min, least(ti.target_reps_max, ti.target_reps_min + 1 + 2 * (s.week % 2) + (n = 1)::int - n / 3))
from seed_sessions s
join public.workouts w on w.date = s.date
join public.template_items ti on ti.template_id = s.template_id
join public.exercises e on e.id = ti.exercise_id
join seed_loads l on l.exercise = e.name
cross join lateral generate_series(1, ti.target_sets) as n
order by s.date, ti.position, n;

insert into public.body_weight (date, weight_kg)
select today - days_ago, kg
from seed_clock
cross join (values (41, 72.4), (34, 72.6), (26, 72.5), (19, 72.9), (11, 73.1), (4, 73.0)) as entry(days_ago, kg);

insert into public.cardio_log (date, type, duration_min)
select today - days_ago, type, minutes
from seed_clock
cross join (values (24, 'Hike', 130), (9, 'Badminton', 75)) as entry(days_ago, type, minutes);

drop table seed_clock, seed_loads, seed_sessions;
