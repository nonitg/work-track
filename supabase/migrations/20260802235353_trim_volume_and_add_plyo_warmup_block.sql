
begin;

delete from template_items where template_id in (1, 3);

insert into template_items (template_id, exercise_id, position, target_sets, target_reps_min, target_reps_max, notes)
select v.template_id, e.id, v.position, v.target_sets, v.reps_min, v.reps_max, v.notes
from (values
  (1, 'Back squat',                     1, 3,  5,  8, 'Main lower-body strength lift. Try hack squat or heel-elevated squat if ankles feel tight.'),
  (1, 'Romanian deadlift',              2, 3,  6, 10, 'Hamstrings, glutes, hinge strength.'),
  (1, 'Standing calf raise',            3, 4,  8, 12, 'Gastrocnemius. Slow stretch at the bottom, pause, no bouncing.'),
  (1, 'Tibialis raise',                 4, 2, 15, 25, 'Front of shin, ankle balance. Twice a week now — also on Lower B.'),
  (1, 'Seated leg curl',                5, 3, 10, 15, 'Hamstrings.'),
  (1, 'Hip abduction machine',          6, 3, 12, 20, 'Glute medius/abductors. Controlled reps, slight forward lean.'),
  (1, 'Plank',                          7, 3,  1,  1, '30–60 sec. Brace hard.'),
  (1, 'Preacher curl',                  8, 3,  8, 12, 'Short-head biceps under stretch. Controlled; stop just short of full extension. Superset with the pressdown.'),
  (1, 'Triceps rope pressdown',         9, 3, 10, 15, 'Triceps. Superset with preacher curl.'),

  (3, 'Trap-bar deadlift',              1, 3,  5,  8, 'Trap bar preferred. Strong, clean reps before maximal weight.'),
  (3, 'Bulgarian split squat',          2, 3,  8, 12, 'Legs, glutes, balance. Reps per leg.'),
  (3, 'Step-down',                      3, 3,  8, 12, 'Loaded eccentric — the specific quality hiking descents demand. Slow on the way down. Reps per leg.'),
  (3, 'Seated calf raise',              4, 4, 10, 15, 'Soleus — the calf head that matters most for hiking and ankle stiffness.'),
  (3, 'Tibialis raise',                 5, 2, 15, 25, 'Front of shin, ankle balance. Second exposure of the week.'),
  (3, 'Leg extension',                  6, 3, 10, 15, 'Quad and knee capacity.'),
  (3, 'Side plank',                     7, 3,  1,  1, '30–45 sec per side. Core and hip stability.'),
  (3, 'Farmer carry',                   8, 4,  1,  1, '20–40 m per set. Grip, traps, core, functional strength.'),
  (3, 'Incline dumbbell curl',          9, 3,  8, 12, 'Long-head biceps. Bench at 45-60 degrees, arms hang straight down. Light and strict. Superset with the overhead extension.'),
  (3, 'Overhead triceps extension',    10, 3, 10, 15, 'Long-head triceps. Superset with incline curl.'),
  (3, 'Face pull',                     11, 3, 12, 20, 'Rear delts and mid-traps. Third back exposure of the week — light, high rep.')
) as v(template_id, exercise_name, position, target_sets, reps_min, reps_max, notes)
join exercises e on e.name = v.exercise_name;

update template_items
set target_sets = 3
where template_id = 4
  and exercise_id = (select id from exercises where name = 'Face pull');

update templates
set warmup = '3–5 min easy cardio (bike, treadmill, rower, or elliptical).
Lower-body mobility: bodyweight squats, glute bridges, lunges.
Plyo block, 8–10 min: pogo hops 3 × 20, broad jump 3 × 3, lateral bound 3 × 5/side. Land quiet, rest fully between sets. Power and ankle stiffness — do it fresh, before the squat, and stop the moment landings get sloppy.
Warm-up sets for back squat: empty bar × 10, light × 5, medium × 3, then working sets.
Do not jump straight into heavy sets cold.'
where id = 1;

update templates
set warmup = '3–5 min easy cardio (bike, treadmill, rower, or elliptical).
Lower-body mobility: bodyweight squats, glute bridges, lunges, ankle rocks.
Plyo block, 8–10 min: pogo hops 3 × 20, broad jump 3 × 3, lateral bound 3 × 5/side. Land quiet, rest fully between sets. Power and ankle stiffness — do it fresh, before the deadlift, and stop the moment landings get sloppy.
Warm-up sets for trap-bar deadlift: light × 5, medium × 3, then working sets.
Do not jump straight into heavy sets cold.'
where id = 3;

commit;;
