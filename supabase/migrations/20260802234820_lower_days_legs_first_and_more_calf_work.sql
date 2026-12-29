
begin;

delete from template_items where template_id in (1, 3);

insert into template_items (template_id, exercise_id, position, target_sets, target_reps_min, target_reps_max, notes)
select v.template_id, e.id, v.position, v.target_sets, v.reps_min, v.reps_max, v.notes
from (values
  (1, 'Back squat',                     1, 3,  5,  8, 'Main lower-body strength lift. Try hack squat or heel-elevated squat if ankles feel tight.'),
  (1, 'Romanian deadlift',              2, 3,  6, 10, 'Hamstrings, glutes, hinge strength.'),
  (1, 'Leg press',                      3, 3,  8, 12, 'Controlled reps, good depth.'),
  (1, 'Standing calf raise',            4, 4,  8, 12, 'Gastrocnemius. Slow stretch at the bottom, pause, no bouncing.'),
  (1, 'Tibialis raise',                 5, 2, 15, 25, 'Front of shin, ankle balance. Twice a week now — also on Lower B.'),
  (1, 'Seated leg curl',                6, 3, 10, 15, 'Hamstrings.'),
  (1, 'Hip abduction machine',          7, 3, 12, 20, 'Glute medius/abductors. Controlled reps, slight forward lean.'),
  (1, 'Plank',                          8, 3,  1,  1, '30–60 sec. Brace hard.'),
  (1, 'Preacher curl',                  9, 3,  8, 12, 'Short-head biceps under stretch. Controlled; stop just short of full extension. Superset with the pressdown.'),
  (1, 'Triceps rope pressdown',        10, 3, 10, 15, 'Triceps. Superset with preacher curl.'),

  (3, 'Trap-bar deadlift',              1, 3,  5,  8, 'Trap bar preferred. Strong, clean reps before maximal weight.'),
  (3, 'Bulgarian split squat',          2, 3,  8, 12, 'Legs, glutes, balance. Reps per leg.'),
  (3, 'Step-down',                      3, 3,  8, 12, 'Loaded eccentric — the specific quality hiking descents demand. Slow on the way down. Reps per leg.'),
  (3, 'Seated calf raise',              4, 4, 10, 15, 'Soleus — the calf head that matters most for hiking and ankle stiffness.'),
  (3, 'Tibialis raise',                 5, 2, 15, 25, 'Front of shin, ankle balance. Second exposure of the week.'),
  (3, 'Leg extension',                  6, 3, 10, 15, 'Quad and knee capacity.'),
  (3, 'Hip adduction machine',          7, 3, 12, 20, 'Adductors. Controlled, full range.'),
  (3, 'Side plank',                     8, 3,  1,  1, '30–45 sec per side. Core and hip stability.'),
  (3, 'Farmer carry',                   9, 4,  1,  1, '20–40 m per set. Grip, traps, core, functional strength.'),
  (3, 'Incline dumbbell curl',         10, 3,  8, 12, 'Long-head biceps. Bench at 45-60 degrees, arms hang straight down. Light and strict. Superset with the overhead extension.'),
  (3, 'Overhead triceps extension',    11, 3, 10, 15, 'Long-head triceps. Superset with incline curl.'),
  (3, 'Face pull',                     12, 3, 12, 20, 'Rear delts and mid-traps. Third back exposure of the week — light, high rep.')
) as v(template_id, exercise_name, position, target_sets, reps_min, reps_max, notes)
join exercises e on e.name = v.exercise_name;

commit;;
