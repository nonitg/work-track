
update templates set position = position + 100;
update templates set position = 1 where name = 'Lower A';
update templates set position = 2 where name = 'Upper A';
update templates set position = 4 where name = 'Lower B';
update templates set position = 5 where name = 'Upper B';

insert into templates (name, day_label, position, warmup)
values (
  'Accessory',
  'Wednesday',
  3,
  'Do this after the ruck, or on its own. This is the light day — it should not feel like a second hard session.
3–5 min easy cardio, or skip it if the ruck already covered that.
Upper-body activation: band pull-aparts, light rows, wrist circles.
No heavy warm-up sets needed — the first set of each exercise is the warm-up. Start light and strict.
Run the four supersets back to back: A preacher/pressdown, B incline curl/overhead extension, C hammer curl, D wrist curl/reverse wrist curl. About 25 min.'
);

insert into template_items (template_id, exercise_id, position, target_sets, target_reps_min, target_reps_max, notes)
select t.id, e.id, v.position, v.target_sets, v.reps_min, v.reps_max, v.notes
from (values
  ('Preacher curl',              1, 3,  8, 12, 'Short-head biceps under stretch. Controlled; stop just short of full extension. Superset A with the rope pressdown.'),
  ('Triceps rope pressdown',     2, 3, 10, 15, 'Triceps. Superset A with the preacher curl.'),
  ('Incline dumbbell curl',      3, 3,  8, 12, 'Long-head biceps. Bench at 45–60 degrees, arms hang straight down. Light and strict. Superset B with the overhead extension.'),
  ('Overhead triceps extension', 4, 3, 10, 15, 'Long-head triceps. Superset B with the incline curl.'),
  ('Hammer curl',                5, 2, 10, 15, 'Brachialis and brachioradialis. Neutral grip. Reps per side. Superset C.'),
  ('Wrist curl',                 6, 2, 15, 25, 'Wrist flexors. Superset D with the reverse wrist curl.'),
  ('Reverse wrist curl',         7, 2, 15, 25, 'Wrist extensors. Light weight, full range. Elbow health — this is what protects against racket-sport elbow. Superset D.')
) as v(exercise_name, position, target_sets, reps_min, reps_max, notes)
join exercises e on e.name = v.exercise_name
cross join (select id from templates where name = 'Accessory') t;

delete from template_items ti
using templates t, exercises e
where ti.template_id = t.id and ti.exercise_id = e.id
  and (
    (t.name = 'Lower A' and e.name in ('Preacher curl', 'Triceps rope pressdown'))
    or (t.name = 'Upper A' and e.name in ('Hammer curl', 'Wrist curl', 'Reverse wrist curl'))
    or (t.name = 'Lower B' and e.name in ('Incline dumbbell curl', 'Overhead triceps extension', 'Face pull'))
  );

update template_items ti
set exercise_id = (select id from exercises where name = 'Incline dumbbell press'),
    target_sets = 4,
    notes = 'Upper chest and front delts. Bench at 30 degrees — steeper turns it into a shoulder press. Upper A covers the flat press, so this is the week''s only incline.'
from templates t, exercises e
where ti.template_id = t.id and ti.exercise_id = e.id
  and t.name = 'Upper B' and e.name = 'Dumbbell bench press';;
