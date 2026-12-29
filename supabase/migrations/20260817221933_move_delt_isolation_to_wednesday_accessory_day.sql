
update template_items set position = position + 100
where template_id = (select id from templates where name = 'Accessory');

update template_items ti
set position = v.position
from (values
  ('Preacher curl',              1),
  ('Triceps rope pressdown',     2),
  ('Incline dumbbell curl',      3),
  ('Overhead triceps extension', 4),
  ('Hammer curl',                7),
  ('Wrist curl',                 8),
  ('Reverse wrist curl',         9)
) as v(exercise_name, position)
join exercises e on e.name = v.exercise_name
where ti.exercise_id = e.id
  and ti.template_id = (select id from templates where name = 'Accessory');

insert into template_items (template_id, exercise_id, position, target_sets, target_reps_min, target_reps_max, notes)
select t.id, e.id, v.position, v.target_sets, v.reps_min, v.reps_max, v.notes
from (values
  ('Cable lateral raise', 5, 3, 12, 20, 'Side delts. Second exposure of the week after Upper A. Lead with the elbow, no swinging. Superset C with the rear-delt fly.'),
  ('Rear-delt fly',       6, 3, 12, 20, 'Rear delts. The upper-back separation you are after comes from here, not from the lats. Also the counterweight to overhead racket sport. Superset C with the cable lateral.')
) as v(exercise_name, position, target_sets, reps_min, reps_max, notes)
join exercises e on e.name = v.exercise_name
cross join (select id from templates where name = 'Accessory') t;

delete from template_items ti
using templates t, exercises e
where ti.template_id = t.id and ti.exercise_id = e.id
  and t.name = 'Upper B' and e.name in ('Rear-delt fly', 'Cable lateral raise');

update template_items ti
set position = v.position
from (values
  ('Overhead press',           1),
  ('Lat pulldown',             2),
  ('Single-arm dumbbell row',  3),
  ('Incline dumbbell press',   4),
  ('Back extension',           5),
  ('Barbell shrug',            6),
  ('Face pull',                7)
) as v(exercise_name, position)
join exercises e on e.name = v.exercise_name
where ti.exercise_id = e.id
  and ti.template_id = (select id from templates where name = 'Upper B');

update templates
set warmup = 'Do this after the ruck, or on its own. This is the light day — it should not feel like a second hard session.
3–5 min easy cardio, or skip it if the ruck already covered that.
Upper-body activation: band pull-aparts, light rows, wrist circles.
No heavy warm-up sets needed — the first set of each exercise is the warm-up. Start light and strict.
Run the five supersets back to back: A preacher/pressdown, B incline curl/overhead extension, C cable lateral/rear-delt fly, D hammer curl, E wrist curl/reverse wrist curl. About 35 min.'
where name = 'Accessory';;
