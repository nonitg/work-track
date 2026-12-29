
insert into exercises (name, category, bilateral, notes) values
  ('Hip abduction machine', 'accessory', true, null),
  ('Copenhagen plank', 'core', false, null),
  ('Preacher curl',            'arm_iso',         true,  'Short-head biceps with a loaded stretch at the bottom. Stop just short of full lockout to spare the biceps tendon.'),
  ('Incline dumbbell curl',    'arm_iso',         false, 'Long-head biceps. Arm hangs behind the body = maximal stretch. Light weight, strict.'),
  ('Single-arm dumbbell row',  'pull_horizontal', false, 'One knee and one hand on the bench. Spine braced and supported — replaces the unsupported bent-over row.'),
  ('Inverted row',             'pull_horizontal', true,  'Bar in the rack or Smith. Spine neutral, zero spinal load. Lower the bar or raise the feet to make it harder.'),
  ('Straight-arm pulldown',    'accessory',       true,  'Lat isolation through shoulder extension. Biggest single addition for back width.'),
  ('Wrist curl',               'arm_iso',         true,  'Wrist flexors. High reps.'),
  ('Reverse wrist curl',       'arm_iso',         true,  'Wrist extensors. Undertrained in all pulling programs; protects the elbow.'),
  ('Hip adduction machine',    'accessory',       true,  'Adductors. Loadable replacement for the Copenhagen plank.'),
  ('Barbell shrug',            'accessory',       true,  'Direct upper trap. Straight up, pause at the top, no rolling.'),
  ('Back extension',           'hinge',           true,  '45-degree bench. Spinal erectors. Controlled, moderate load, no hyperextension at the top.'),
  ('Weighted ruck',            'cardio',          true,  'Backpack walk. Start ~5 kg, add 2.5 kg every 2-3 weeks. Direct transfer to backpack trap endurance.')
on conflict do nothing;

update template_items set target_sets = 3
 where template_id = 1 and exercise_id = (select id from exercises where name = 'Hip abduction machine');

update template_items
   set exercise_id = (select id from exercises where name = 'Single-arm dumbbell row'),
       notes = 'Back thickness. One knee and one hand on the bench so the spine is supported. Reps per side.'
 where template_id = 2 and position = 3;

update template_items
   set exercise_id = (select id from exercises where name = 'Straight-arm pulldown'),
       target_sets = 3, target_reps_min = 12, target_reps_max = 15,
       notes = 'Lat isolation. Slight forward lean, arms stay straight, feel the stretch overhead.'
 where template_id = 2 and position = 5;

update template_items
   set exercise_id = (select id from exercises where name = 'Preacher curl'),
       target_sets = 3, target_reps_min = 8, target_reps_max = 12,
       notes = 'Short-head biceps under stretch. Controlled; stop just short of full extension.'
 where template_id = 2 and position = 7;

insert into template_items (template_id, exercise_id, position, target_sets, target_reps_min, target_reps_max, notes)
select 2, id, 9, 3, 10, 15, 'Brachialis and brachioradialis. Neutral grip. Reps per side.'
  from exercises where name = 'Hammer curl';

insert into template_items (template_id, exercise_id, position, target_sets, target_reps_min, target_reps_max, notes)
select 2, id, 10, 2, 15, 25, 'Wrist flexors. Superset with reverse wrist curl.'
  from exercises where name = 'Wrist curl';

insert into template_items (template_id, exercise_id, position, target_sets, target_reps_min, target_reps_max, notes)
select 2, id, 11, 2, 15, 25, 'Wrist extensors. Light weight, full range. Elbow health.'
  from exercises where name = 'Reverse wrist curl';

update template_items
   set exercise_id = (select id from exercises where name = 'Hip adduction machine'),
       target_sets = 3, target_reps_min = 12, target_reps_max = 20,
       notes = 'Adductors. Controlled, full range.'
 where template_id = 3 and position = 8;

update template_items set position = position + 100 where template_id = 4;

update template_items set position = 1
 where template_id = 4 and exercise_id = (select id from exercises where name = 'Overhead press');
update template_items set position = 2
 where template_id = 4 and exercise_id = (select id from exercises where name = 'Lat pulldown');

update template_items
   set exercise_id = (select id from exercises where name = 'Inverted row'),
       position = 3,
       notes = 'Mid-back, spine neutral. Raise the feet or lower the bar to progress; hold a plate on the chest once bodyweight is easy.'
 where template_id = 4 and exercise_id = (select id from exercises where name = 'Seated cable row');

update template_items set position = 4
 where template_id = 4 and exercise_id = (select id from exercises where name = 'Dumbbell bench press');
update template_items set position = 6
 where template_id = 4 and exercise_id = (select id from exercises where name = 'Face pull');
update template_items set position = 7
 where template_id = 4 and exercise_id = (select id from exercises where name = 'Cable lateral raise');

update template_items
   set exercise_id = (select id from exercises where name = 'Incline dumbbell curl'),
       target_sets = 3, target_reps_min = 8, target_reps_max = 12, position = 8,
       notes = 'Long-head biceps. Bench at 45-60 degrees, arms hang straight down. Light and strict.'
 where template_id = 4 and exercise_id = (select id from exercises where name = 'Hammer curl');

update template_items set position = 9
 where template_id = 4 and exercise_id = (select id from exercises where name = 'Overhead triceps extension');

update template_items
   set exercise_id = (select id from exercises where name = 'Back extension'),
       target_sets = 3, target_reps_min = 10, target_reps_max = 15, position = 10,
       notes = 'Spinal erectors, posture, long-term back health. Hold a plate at the chest once bodyweight is easy. No hyperextension at the top.'
 where template_id = 4 and exercise_id = (select id from exercises where name = 'Bear-hug carry');

insert into template_items (template_id, exercise_id, position, target_sets, target_reps_min, target_reps_max, notes)
select 4, id, 5, 3, 10, 15, 'Direct upper trap. Builds tolerance for carrying a loaded backpack. Straight up, pause, no rolling.'
  from exercises where name = 'Barbell shrug';
;
