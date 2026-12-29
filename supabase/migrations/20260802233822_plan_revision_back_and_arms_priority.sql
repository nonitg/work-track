
begin;

delete from template_items where template_id in (1, 2, 3, 4);

insert into template_items (template_id, exercise_id, position, target_sets, target_reps_min, target_reps_max, notes)
select v.template_id, e.id, v.position, v.target_sets, v.reps_min, v.reps_max, v.notes
from (values
  (1, 'Preacher curl',                  1, 3,  8, 12, 'Short-head biceps under stretch. Controlled; stop just short of full extension. Superset with the pressdown.'),
  (1, 'Triceps rope pressdown',         2, 3, 10, 15, 'Triceps. Superset with preacher curl.'),
  (1, 'Back squat',                     3, 3,  5,  8, 'Main lower-body strength lift. Try hack squat or heel-elevated squat if ankles feel tight.'),
  (1, 'Romanian deadlift',              4, 3,  6, 10, 'Hamstrings, glutes, hinge strength. Use straps — the curls came first and grip will be the limiter, not the hamstrings.'),
  (1, 'Leg press',                      5, 3,  8, 12, 'Controlled reps, good depth.'),
  (1, 'Seated leg curl',                6, 3, 10, 15, 'Hamstrings.'),
  (1, 'Standing calf raise',            7, 3,  8, 12, 'Slow stretch at bottom.'),
  (1, 'Tibialis raise',                 8, 3, 15, 25, 'Front of shin, ankle balance.'),
  (1, 'Plank',                          9, 3,  1,  1, '30–60 sec. Brace hard.'),
  (1, 'Hip abduction machine',         10, 3, 12, 20, 'Glute medius/abductors. Controlled reps, slight forward lean.'),

  (2, 'Bench press',                    1, 3,  5,  8, 'Main push lift.'),
  (2, 'Chest-supported row',            2, 4,  8, 12, 'Primary back-thickness lift. Chest on the incline bench so the spine is fully supported. Drive the elbows down and back, squeeze the shoulder blades at the top.'),
  (2, 'Assisted pull-up',               3, 3,  6, 10, 'Use assisted machine or lat pulldown until clean bodyweight reps are possible.'),
  (2, 'Seated dumbbell shoulder press', 4, 3,  6, 10, 'Shoulders.'),
  (2, 'Straight-arm pulldown',          5, 3, 12, 15, 'Lat isolation. Slight forward lean, arms stay straight, feel the stretch overhead.'),
  (2, 'Cable lateral raise',            6, 3, 12, 20, 'Side delts.'),
  (2, 'Hammer curl',                    7, 3, 10, 15, 'Brachialis and brachioradialis. Neutral grip. Reps per side.'),
  (2, 'Wrist curl',                     8, 2, 15, 25, 'Wrist flexors. Superset with reverse wrist curl.'),
  (2, 'Reverse wrist curl',             9, 2, 15, 25, 'Wrist extensors. Light weight, full range. Elbow health.'),

  (3, 'Incline dumbbell curl',          1, 3,  8, 12, 'Long-head biceps. Bench at 45-60 degrees, arms hang straight down. Light and strict. Superset with the overhead extension.'),
  (3, 'Overhead triceps extension',     2, 3, 10, 15, 'Long-head triceps. Superset with incline curl.'),
  (3, 'Face pull',                      3, 3, 12, 20, 'Rear delts and mid-traps. Third back exposure of the week — light, high rep, no fatigue cost to the hinge.'),
  (3, 'Trap-bar deadlift',              4, 3,  5,  8, 'Trap bar preferred. Strong, clean reps before maximal weight. Use straps — arms were trained first today.'),
  (3, 'Bulgarian split squat',          5, 3,  8, 12, 'Legs, glutes, balance. Reps per leg.'),
  (3, 'Step-down',                      6, 3,  8, 12, 'Very useful for hiking descents. Reps per leg.'),
  (3, 'Leg extension',                  7, 3, 10, 15, 'Quad and knee capacity.'),
  (3, 'Seated calf raise',              8, 3, 10, 15, 'Soleus, ankle/calf strength.'),
  (3, 'Side plank',                     9, 3,  1,  1, '30–45 sec per side. Core and hip stability.'),
  (3, 'Farmer carry',                  10, 4,  1,  1, '20–40 m per set. Grip, traps, core, functional strength.'),
  (3, 'Hip adduction machine',         11, 3, 12, 20, 'Adductors. Controlled, full range.'),

  (4, 'Overhead press',                 1, 3,  5,  8, 'Main shoulder strength. Machine shoulder press is fine.'),
  (4, 'Lat pulldown',                   2, 3,  8, 12, 'Lats. Use a different grip width than the Upper A pull-up.'),
  (4, 'Single-arm dumbbell row',        3, 3,  8, 12, 'Back thickness. One knee and one hand on the bench so the spine is supported. Reps per side.'),
  (4, 'Dumbbell bench press',           4, 3,  8, 12, 'Chest.'),
  (4, 'Back extension',                 5, 3, 10, 15, 'Spinal erectors, posture, long-term back health. Hold a plate at the chest once bodyweight is easy. No hyperextension at the top.'),
  (4, 'Barbell shrug',                  6, 3, 10, 15, 'Direct upper trap. Builds tolerance for carrying a loaded backpack. Straight up, pause, no rolling.'),
  (4, 'Face pull',                      7, 4, 12, 20, 'Rear delts, mid-traps, posture.'),
  (4, 'Rear-delt fly',                  8, 3, 12, 20, 'Rear delts. The upper-back separation you are after comes from here, not from the lats.'),
  (4, 'Cable lateral raise',            9, 3, 12, 20, 'Side delts, appearance.')
) as v(template_id, exercise_name, position, target_sets, reps_min, reps_max, notes)
join exercises e on e.name = v.exercise_name;

commit;;
