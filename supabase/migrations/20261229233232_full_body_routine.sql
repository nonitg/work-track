alter table public.exercises drop constraint exercises_category_check;
alter table public.exercises add constraint exercises_category_check check (category in (
  'squat', 'hinge', 'lunge', 'push_horizontal', 'push_vertical', 'pull_horizontal', 'pull_vertical',
  'calf', 'core', 'arm_iso', 'carry', 'accessory', 'cardio', 'mobility', 'power'
));

update public.exercises e
set name = v.new_name
from (values
  ('Bench press', 'Barbell bench press'),
  ('Tibialis raise', 'Tibialis raises'),
  ('Wrist curl', 'Wrist curls'),
  ('Reverse wrist curl', 'Reverse wrist curls'),
  ('Triceps rope pressdown', 'Rope triceps pressdown'),
  ('Incline treadmill walk', 'Incline treadmill walk or cycling'),
  ('Knee-to-wall ankle rock', 'Knee-to-wall ankle mobility')
) as v(old_name, new_name)
where e.name = v.old_name;

update public.exercises set unit = 'min' where name = 'Incline treadmill walk or cycling';
update public.exercises set bodyweight = true
where name in ('Incline treadmill walk or cycling', 'Knee-to-wall ankle mobility');
update public.exercises set bilateral = true where name in ('Cable lateral raise', 'Hammer curl');

insert into public.exercises (name, category, bilateral, bodyweight) values
  ('Broad jumps', 'power', true, true),
  ('Lateral bounds', 'power', false, true),
  ('Pull-ups', 'pull_vertical', true, true),
  ('Bird dogs', 'core', false, true),
  ('Machine abdominal crunch', 'core', true, false),
  ('Reverse pec deck', 'accessory', true, false),
  ('Supported split squat', 'lunge', false, false),
  ('Chest-supported machine row', 'pull_horizontal', true, false),
  ('Light paused bench press', 'push_horizontal', true, false),
  ('Glute-drive machine', 'hinge', true, false),
  ('Overhead cable triceps extension', 'arm_iso', true, false);

update public.templates set weekday = null, position = position + 100;

insert into public.templates (name, day_label, position, weekday, focus, starts_on, note) values
  ('Full Body A', 'Monday', 1, 1, 'full', '2026-12-29', null),
  ('Cardio, core, mobility and forearms', 'Tuesday', 2, 2, 'light', '2026-12-29', null),
  ('Full Body B', 'Wednesday', 3, 3, 'full', '2026-12-29', null),
  ('Upper-body emphasis', 'Friday', 5, 5, 'upper', '2026-12-29', null),
  ('Athleticism', 'Saturday', 6, 6, 'sport', '2026-12-29',
   'Badminton, 45–60 minutes. Or rest Saturday and go rock climbing Sunday.');

insert into public.template_items
  (template_id, exercise_id, position, target_sets, target_reps_min, target_reps_max, notes)
select t.id, e.id, v.position, v.sets, v.lo, v.hi, v.notes
from (values
  ('Full Body A', 1, 'Broad jumps', 2, 3, 3, null),
  ('Full Body A', 2, 'Barbell bench press', 3, 6, 8, null),
  ('Full Body A', 3, 'Leg press', 3, 8, 12, null),
  ('Full Body A', 4, 'Pull-ups', 3, 4, 8, null),
  ('Full Body A', 5, 'Seated leg curl', 2, 10, 15, null),
  ('Full Body A', 6, 'Standing calf raise', 2, 10, 15, null),
  ('Full Body A', 7, 'Cable lateral raise', 2, 12, 20, null),
  ('Full Body A', 8, 'Reverse pec deck', 3, 12, 20, 'Rear delts.'),
  ('Cardio, core, mobility and forearms', 1, 'Incline treadmill walk or cycling', 1, 30, 30, null),
  ('Cardio, core, mobility and forearms', 2, 'Knee-to-wall ankle mobility', 2, 8, 8, null),
  ('Cardio, core, mobility and forearms', 3, 'Tibialis raises', 2, 15, 25, null),
  ('Cardio, core, mobility and forearms', 4, 'Bird dogs', 2, 8, 8, null),
  ('Cardio, core, mobility and forearms', 5, 'Side plank', 2, 30, 45, null),
  ('Cardio, core, mobility and forearms', 6, 'Machine abdominal crunch', 2, 10, 15, null),
  ('Cardio, core, mobility and forearms', 7, 'Wrist curls', 1, 15, 20, null),
  ('Cardio, core, mobility and forearms', 8, 'Reverse wrist curls', 1, 15, 20, null),
  ('Full Body B', 1, 'Lateral bounds', 2, 3, 3, null),
  ('Full Body B', 2, 'Supported split squat', 2, 8, 12, null),
  ('Full Body B', 3, 'Chest-supported machine row', 2, 8, 12, null),
  ('Full Body B', 4, 'Light paused bench press', 2, 8, 10, null),
  ('Full Body B', 5, 'Glute-drive machine', 2, 8, 12, null),
  ('Full Body B', 6, 'Seated calf raise', 2, 12, 20, null),
  ('Full Body B', 7, 'Preacher curl', 2, 8, 12, null),
  ('Full Body B', 8, 'Rope triceps pressdown', 2, 10, 15, null),
  ('Upper-body emphasis', 1, 'Incline dumbbell press', 3, 8, 12, null),
  ('Upper-body emphasis', 2, 'Seated cable row', 3, 8, 12, null),
  ('Upper-body emphasis', 3, 'Lat pulldown', 2, 8, 12, 'Climbing this weekend: do fewer.'),
  ('Upper-body emphasis', 4, 'Machine shoulder press', 2, 8, 12, null),
  ('Upper-body emphasis', 5, 'Seated leg curl', 2, 10, 15, null),
  ('Upper-body emphasis', 6, 'Cable lateral raise', 2, 12, 20, null),
  ('Upper-body emphasis', 7, 'Hammer curl', 2, 10, 15, 'Climbing this weekend: skip these.'),
  ('Upper-body emphasis', 8, 'Overhead cable triceps extension', 2, 10, 15, null)
) as v(template_name, position, exercise_name, sets, lo, hi, notes)
left join public.templates t on t.name = v.template_name
left join public.exercises e on e.name = v.exercise_name;
