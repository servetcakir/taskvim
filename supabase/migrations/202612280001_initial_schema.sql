begin;

create schema if not exists taskvim_private;
revoke all on schema taskvim_private from public, anon, authenticated;

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 160 and title ~ '[^[:space:]]'),
  description text not null default '' check (char_length(description) <= 5000),
  status text not null default 'todo' check (status in ('todo', 'in_progress', 'in_review', 'done')),
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high')),
  due_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  status_changed_at timestamptz not null default now(),
  unique (user_id, id)
);

create table public.team_members (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80 and name ~ '[^[:space:]]'),
  avatar_color text not null default '#64748B' check (avatar_color ~ '^#[0-9A-Fa-f]{6}$'),
  created_at timestamptz not null default now(),
  unique (user_id, id)
);

create table public.labels (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40 and name ~ '[^[:space:]]'),
  color text not null default '#64748B' check (color ~ '^#[0-9A-Fa-f]{6}$'),
  created_at timestamptz not null default now(),
  unique (user_id, id)
);

create table public.task_assignees (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  task_id uuid not null,
  member_id uuid not null,
  assigned_at timestamptz not null default now(),
  primary key (task_id, member_id),
  constraint task_assignees_task_owner_fkey
    foreign key (user_id, task_id) references public.tasks(user_id, id) on delete cascade,
  constraint task_assignees_member_owner_fkey
    foreign key (user_id, member_id) references public.team_members(user_id, id) on delete cascade
);

create table public.task_labels (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  task_id uuid not null,
  label_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (task_id, label_id),
  constraint task_labels_task_owner_fkey
    foreign key (user_id, task_id) references public.tasks(user_id, id) on delete cascade,
  constraint task_labels_label_owner_fkey
    foreign key (user_id, label_id) references public.labels(user_id, id) on delete cascade
);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  task_id uuid not null,
  body text not null check (char_length(body) between 1 and 2000 and body ~ '[^[:space:]]'),
  created_at timestamptz not null default now(),
  constraint comments_task_owner_fkey
    foreign key (user_id, task_id) references public.tasks(user_id, id) on delete cascade
);

create table public.task_activity (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  task_id uuid not null,
  event_type text not null check (
    event_type in ('created', 'status_changed', 'task_updated', 'assignee_added',
      'assignee_removed', 'label_added', 'label_removed')
  ),
  change_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint task_activity_task_owner_fkey
    foreign key (user_id, task_id) references public.tasks(user_id, id) on delete cascade
);

create index tasks_owner_status_idx on public.tasks (user_id, status, status_changed_at, id);
create unique index labels_owner_name_idx on public.labels (user_id, lower(btrim(name)));
create index task_assignees_owner_task_idx on public.task_assignees (user_id, task_id);
create index task_assignees_owner_member_idx on public.task_assignees (user_id, member_id);
create index task_labels_owner_task_idx on public.task_labels (user_id, task_id);
create index task_labels_owner_label_idx on public.task_labels (user_id, label_id);
create index comments_owner_task_created_idx on public.comments (user_id, task_id, created_at, id);
create index activity_owner_task_created_idx on public.task_activity (user_id, task_id, created_at, id);

alter table public.tasks enable row level security;
alter table public.team_members enable row level security;
alter table public.labels enable row level security;
alter table public.task_assignees enable row level security;
alter table public.task_labels enable row level security;
alter table public.comments enable row level security;
alter table public.task_activity enable row level security;

revoke all on public.tasks, public.team_members, public.labels, public.task_assignees,
  public.task_labels, public.comments, public.task_activity from public, anon, authenticated;

grant select, delete on public.tasks to authenticated;
grant insert (id, title, description, status, priority, due_date) on public.tasks to authenticated;
grant update (title, description, status, priority, due_date) on public.tasks to authenticated;

grant select, delete on public.team_members to authenticated;
grant insert (id, name, avatar_color) on public.team_members to authenticated;
grant update (name, avatar_color) on public.team_members to authenticated;

grant select, delete on public.labels to authenticated;
grant insert (id, name, color) on public.labels to authenticated;
grant update (name, color) on public.labels to authenticated;

grant select, delete on public.task_assignees, public.task_labels to authenticated;
grant insert (task_id, member_id) on public.task_assignees to authenticated;
grant insert (task_id, label_id) on public.task_labels to authenticated;

grant select, delete on public.comments to authenticated;
grant insert (task_id, body) on public.comments to authenticated;

grant select on public.task_activity to authenticated;

create policy tasks_select on public.tasks for select to authenticated
  using ((select auth.uid()) = user_id);
create policy tasks_insert on public.tasks for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy tasks_update on public.tasks for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy tasks_delete on public.tasks for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy team_members_select on public.team_members for select to authenticated
  using ((select auth.uid()) = user_id);
create policy team_members_insert on public.team_members for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy team_members_update on public.team_members for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy team_members_delete on public.team_members for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy labels_select on public.labels for select to authenticated
  using ((select auth.uid()) = user_id);
create policy labels_insert on public.labels for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy labels_update on public.labels for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy labels_delete on public.labels for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy task_assignees_select on public.task_assignees for select to authenticated
  using ((select auth.uid()) = user_id);
create policy task_assignees_insert on public.task_assignees for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy task_assignees_delete on public.task_assignees for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy task_labels_select on public.task_labels for select to authenticated
  using ((select auth.uid()) = user_id);
create policy task_labels_insert on public.task_labels for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy task_labels_delete on public.task_labels for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy comments_select on public.comments for select to authenticated
  using ((select auth.uid()) = user_id);
create policy comments_insert on public.comments for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy comments_delete on public.comments for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy task_activity_select on public.task_activity for select to authenticated
  using ((select auth.uid()) = user_id);

create function taskvim_private.stamp_task_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();

  if new.status is distinct from old.status then
    new.status_changed_at := now();
  end if;

  return new;
end;
$$;

create function taskvim_private.record_task_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  changes jsonb := '{}'::jsonb;
begin
  if tg_op = 'INSERT' then
    insert into public.task_activity (user_id, task_id, event_type, change_data)
    values (new.user_id, new.id, 'created', jsonb_build_object('title', new.title));
    return new;
  end if;

  if new.status is distinct from old.status then
    insert into public.task_activity (user_id, task_id, event_type, change_data)
    values (new.user_id, new.id, 'status_changed',
      jsonb_build_object('from', old.status, 'to', new.status));
  end if;

  if new.title is distinct from old.title then
    changes := changes || jsonb_build_object('title', jsonb_build_object('from', old.title, 'to', new.title));
  end if;

  if new.description is distinct from old.description then
    changes := changes || jsonb_build_object('description', jsonb_build_object('from', old.description, 'to', new.description));
  end if;

  if new.priority is distinct from old.priority then
    changes := changes || jsonb_build_object('priority', jsonb_build_object('from', old.priority, 'to', new.priority));
  end if;

  if new.due_date is distinct from old.due_date then
    changes := changes || jsonb_build_object('due_date', jsonb_build_object('from', old.due_date, 'to', new.due_date));
  end if;

  if changes <> '{}'::jsonb then
    insert into public.task_activity (user_id, task_id, event_type, change_data)
    values (new.user_id, new.id, 'task_updated', changes);
  end if;

  return new;
end;
$$;

create function taskvim_private.record_assignee_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  link public.task_assignees;
  member_name text;
  event text;
begin
  if tg_op = 'INSERT' then
    link := new;
    event := 'assignee_added';
  else
    link := old;
    event := 'assignee_removed';
  end if;

  if not exists (select 1 from public.tasks where user_id = link.user_id and id = link.task_id)
    or not exists (select 1 from auth.users where id = link.user_id) then
    return null;
  end if;

  select name into member_name from public.team_members
    where user_id = link.user_id and id = link.member_id;

  insert into public.task_activity (user_id, task_id, event_type, change_data)
  values (link.user_id, link.task_id, event,
    jsonb_build_object('member_id', link.member_id, 'name', member_name));

  return null;
end;
$$;

create function taskvim_private.record_label_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  link public.task_labels;
  label_name text;
  event text;
begin
  if tg_op = 'INSERT' then
    link := new;
    event := 'label_added';
  else
    link := old;
    event := 'label_removed';
  end if;

  if not exists (select 1 from public.tasks where user_id = link.user_id and id = link.task_id)
    or not exists (select 1 from auth.users where id = link.user_id) then
    return null;
  end if;

  select name into label_name from public.labels
    where user_id = link.user_id and id = link.label_id;

  insert into public.task_activity (user_id, task_id, event_type, change_data)
  values (link.user_id, link.task_id, event,
    jsonb_build_object('label_id', link.label_id, 'name', label_name));

  return null;
end;
$$;

revoke all on function taskvim_private.stamp_task_update() from public, anon, authenticated;
revoke all on function taskvim_private.record_task_activity() from public, anon, authenticated;
revoke all on function taskvim_private.record_assignee_activity() from public, anon, authenticated;
revoke all on function taskvim_private.record_label_activity() from public, anon, authenticated;

create trigger stamp_task_update before update on public.tasks
  for each row execute function taskvim_private.stamp_task_update();

create trigger record_task_activity after insert or update on public.tasks
  for each row execute function taskvim_private.record_task_activity();

create trigger record_assignee_activity after insert or delete on public.task_assignees
  for each row execute function taskvim_private.record_assignee_activity();

create trigger record_label_activity after insert or delete on public.task_labels
  for each row execute function taskvim_private.record_label_activity();

commit;
