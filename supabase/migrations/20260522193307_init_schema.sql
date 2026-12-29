
create table exercises (
  id bigserial primary key,
  name text not null unique,
  category text not null check (category in ('squat','hinge','lunge','push_horizontal','push_vertical','pull_horizontal','pull_vertical','calf','core','arm_iso','carry','accessory','cardio','mobility')),
  bilateral boolean not null default true,
  notes text,
  created_at timestamptz not null default now()
);

create table templates (
  id bigserial primary key,
  name text not null unique,
  day_label text not null,
  position int not null,
  created_at timestamptz not null default now()
);

create table template_items (
  id bigserial primary key,
  template_id bigint not null references templates(id) on delete cascade,
  exercise_id bigint not null references exercises(id) on delete restrict,
  position int not null,
  target_sets int not null,
  target_reps_min int not null,
  target_reps_max int not null,
  notes text,
  unique (template_id, position)
);

create table workouts (
  id bigserial primary key,
  date date not null,
  template_id bigint references templates(id) on delete set null,
  notes text,
  duration_min int,
  created_at timestamptz not null default now()
);
create index workouts_date_idx on workouts(date desc);

create table workout_sets (
  id bigserial primary key,
  workout_id bigint not null references workouts(id) on delete cascade,
  exercise_id bigint not null references exercises(id) on delete restrict,
  set_number int not null,
  weight_kg numeric(6,2),
  reps int,
  rpe numeric(3,1),
  is_warmup boolean not null default false,
  notes text,
  created_at timestamptz not null default now()
);
create index workout_sets_workout_idx on workout_sets(workout_id);
create index workout_sets_exercise_idx on workout_sets(exercise_id, created_at desc);

create table body_weight (
  date date primary key,
  weight_kg numeric(5,2) not null,
  notes text,
  created_at timestamptz not null default now()
);

create table nutrition_log (
  date date primary key,
  protein_g int not null default 0,
  kcal_estimate int,
  notes text,
  created_at timestamptz not null default now()
);

create table mobility_log (
  date date primary key,
  knee_to_wall_cm_left numeric(4,1),
  knee_to_wall_cm_right numeric(4,1),
  daily_mobility_done boolean not null default false,
  notes text,
  created_at timestamptz not null default now()
);

create table cardio_log (
  id bigserial primary key,
  date date not null,
  type text not null,
  duration_min int not null,
  notes text,
  created_at timestamptz not null default now()
);
create index cardio_log_date_idx on cardio_log(date desc);

create table sleep_log (
  date date primary key,
  hours numeric(3,1) not null,
  notes text,
  created_at timestamptz not null default now()
);

create table progress_photos (
  id bigserial primary key,
  date date not null,
  storage_path text not null,
  notes text,
  created_at timestamptz not null default now()
);
create index progress_photos_date_idx on progress_photos(date desc);
;
