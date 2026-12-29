create temp table seed_clock as
select ((now() at time zone 'America/Los_Angeles') - interval '4 hours')::date as today;

create temp table seed_loads (exercise, start_lb, step_lb) as
values
  ('Back squat', 135, 10),
  ('Romanian deadlift', 115, 10),
  ('Standing calf raise', 90, 10),
  ('Tibialis raise', 20, 5),
  ('Seated leg curl', 80, 5),
  ('Hip abduction machine', 100, 10),
  ('Plank', 0, 0),
  ('Bench press', 105, 5),
  ('Chest-supported row', 70, 5),
  ('Assisted pull-up', 50, -5),
  ('Seated dumbbell shoulder press', 30, 5),
  ('Straight-arm pulldown', 40, 5),
  ('Cable lateral raise', 10, 0),
  ('Preacher curl', 45, 5),
  ('Triceps rope pressdown', 40, 5),
  ('Incline dumbbell curl', 15, 5),
  ('Overhead triceps extension', 35, 5),
  ('Rear-delt fly', 50, 5),
  ('Hammer curl', 20, 5),
  ('Wrist curl', 25, 5),
  ('Reverse wrist curl', 15, 0),
  ('Trap-bar deadlift', 165, 10),
  ('Bulgarian split squat', 25, 5),
  ('Step-down', 10, 5),
  ('Seated calf raise', 70, 10),
  ('Leg extension', 80, 10),
  ('Side plank', 0, 0),
  ('Farmer carry', 50, 5),
  ('Overhead press', 65, 5),
  ('Lat pulldown', 90, 5),
  ('Single-arm dumbbell row', 45, 5),
  ('Incline dumbbell press', 35, 5),
  ('Back extension', 25, 10),
  ('Barbell shrug', 115, 10),
  ('Face pull', 35, 5);

create temp table seed_sessions as
select d.day::date as date, (d.day::date - (today - 42)) / 7 as week, t.id as template_id
from seed_clock
cross join generate_series(today - 42, today - 1, interval '1 day') as d(day)
join public.templates t on t.weekday = extract(isodow from d.day)
where ((d.day::date - (today - 42)) / 7, t.name) not in ((1, 'Accessory'), (2, 'Lower B'), (4, 'Upper B'));

insert into public.workouts (date, template_id, warmup_done)
select date, template_id, week <> 3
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
