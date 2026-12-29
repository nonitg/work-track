
insert into exercises (name, category, bilateral) values
  ('Back squat', 'squat', true),
  ('Hack squat', 'squat', true),
  ('Heel-elevated squat', 'squat', true),
  ('Leg press', 'squat', true),
  ('Romanian deadlift', 'hinge', true),
  ('Trap-bar deadlift', 'hinge', true),
  ('Conventional deadlift', 'hinge', true),
  ('Hip thrust', 'hinge', true),
  ('Bulgarian split squat', 'lunge', false),
  ('Step-down', 'lunge', false),
  ('Leg extension', 'accessory', true),
  ('Seated leg curl', 'accessory', true),
  ('Lying leg curl', 'accessory', true),
  ('Standing calf raise', 'calf', true),
  ('Seated calf raise', 'calf', true),
  ('Tibialis raise', 'calf', true),
  ('Bench press', 'push_horizontal', true),
  ('Incline dumbbell press', 'push_horizontal', true),
  ('Dumbbell bench press', 'push_horizontal', true),
  ('Overhead press', 'push_vertical', true),
  ('Machine shoulder press', 'push_vertical', true),
  ('Seated dumbbell shoulder press', 'push_vertical', true),
  ('Cable lateral raise', 'accessory', false),
  ('Rear-delt fly', 'accessory', true),
  ('Face pull', 'accessory', true),
  ('Assisted pull-up', 'pull_vertical', true),
  ('Lat pulldown', 'pull_vertical', true),
  ('Chest-supported row', 'pull_horizontal', true),
  ('Seated cable row', 'pull_horizontal', true),
  ('Cable curl', 'arm_iso', true),
  ('Hammer curl', 'arm_iso', false),
  ('Triceps rope pressdown', 'arm_iso', true),
  ('Overhead triceps extension', 'arm_iso', true),
  ('Plank', 'core', true),
  ('Side plank', 'core', false),
  ('Farmer carry', 'carry', true),
  ('Bear-hug carry', 'carry', true),
  ('Sandbag carry', 'carry', true),
  ('Incline treadmill walk', 'cardio', true),
  ('Stair machine', 'cardio', true),
  ('Outdoor hill walk', 'cardio', true),
  ('Easy hike', 'cardio', true),
  ('Knee-to-wall ankle rock', 'mobility', false),
  ('Straight-knee calf stretch', 'mobility', false),
  ('Bent-knee soleus stretch', 'mobility', false);

insert into templates (name, day_label, position) values
  ('Lower A', 'Monday', 1),
  ('Upper A', 'Tuesday', 2),
  ('Lower B', 'Thursday', 3),
  ('Upper B', 'Friday', 4);

with t as (select id from templates where name='Lower A')
insert into template_items (template_id, exercise_id, position, target_sets, target_reps_min, target_reps_max)
select t.id, e.id, x.pos, x.s, x.rmin, x.rmax
from t, (values
  ('Back squat', 1, 3, 5, 8),
  ('Romanian deadlift', 2, 3, 6, 10),
  ('Leg press', 3, 3, 8, 12),
  ('Seated leg curl', 4, 3, 10, 15),
  ('Standing calf raise', 5, 3, 8, 12),
  ('Tibialis raise', 6, 3, 15, 25),
  ('Plank', 7, 3, 1, 1)
) as x(name, pos, s, rmin, rmax)
join exercises e on e.name = x.name;

with t as (select id from templates where name='Upper A')
insert into template_items (template_id, exercise_id, position, target_sets, target_reps_min, target_reps_max)
select t.id, e.id, x.pos, x.s, x.rmin, x.rmax
from t, (values
  ('Bench press', 1, 3, 5, 8),
  ('Assisted pull-up', 2, 3, 6, 10),
  ('Chest-supported row', 3, 3, 8, 12),
  ('Seated dumbbell shoulder press', 4, 3, 6, 10),
  ('Incline dumbbell press', 5, 2, 8, 12),
  ('Cable lateral raise', 6, 3, 12, 20),
  ('Cable curl', 7, 3, 10, 15),
  ('Triceps rope pressdown', 8, 3, 10, 15)
) as x(name, pos, s, rmin, rmax)
join exercises e on e.name = x.name;

with t as (select id from templates where name='Lower B')
insert into template_items (template_id, exercise_id, position, target_sets, target_reps_min, target_reps_max)
select t.id, e.id, x.pos, x.s, x.rmin, x.rmax
from t, (values
  ('Trap-bar deadlift', 1, 3, 5, 8),
  ('Bulgarian split squat', 2, 3, 8, 12),
  ('Step-down', 3, 3, 8, 12),
  ('Leg extension', 4, 3, 10, 15),
  ('Seated calf raise', 5, 3, 10, 15),
  ('Side plank', 6, 3, 1, 1),
  ('Farmer carry', 7, 4, 1, 1)
) as x(name, pos, s, rmin, rmax)
join exercises e on e.name = x.name;

with t as (select id from templates where name='Upper B')
insert into template_items (template_id, exercise_id, position, target_sets, target_reps_min, target_reps_max)
select t.id, e.id, x.pos, x.s, x.rmin, x.rmax
from t, (values
  ('Overhead press', 1, 3, 5, 8),
  ('Lat pulldown', 2, 3, 8, 12),
  ('Dumbbell bench press', 3, 3, 8, 12),
  ('Seated cable row', 4, 3, 8, 12),
  ('Face pull', 5, 3, 12, 20),
  ('Cable lateral raise', 6, 3, 12, 20),
  ('Hammer curl', 7, 3, 10, 15),
  ('Overhead triceps extension', 8, 3, 10, 15),
  ('Bear-hug carry', 9, 4, 1, 1)
) as x(name, pos, s, rmin, rmax)
join exercises e on e.name = x.name;
;
