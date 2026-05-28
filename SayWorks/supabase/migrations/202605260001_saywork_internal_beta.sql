create extension if not exists pgcrypto;

do $$
begin
  create type public.saywork_role as enum ('admin', 'project_manager', 'member');
exception
  when duplicate_object then null;
end $$;

create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.pilot_allowlist (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  email text not null,
  role public.saywork_role not null default 'member',
  created_at timestamptz not null default now(),
  primary key (workspace_id, email)
);

create table if not exists public.workspace_members (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  email text not null,
  display_name text not null,
  initials text not null,
  color text not null default '#126777',
  role public.saywork_role not null default 'member',
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id),
  unique (workspace_id, email)
);

create table if not exists public.channels (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  id text not null,
  name text not null,
  topic text not null default '',
  sort_order integer not null default 0,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  primary key (workspace_id, id)
);

create table if not exists public.tasks (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  id text not null,
  channel_id text not null,
  title text not null,
  assignee_key text not null,
  assignee_id uuid references auth.users(id),
  due_date date not null,
  status text not null check (status in ('todo', 'progress', 'done')),
  priority text not null check (priority in ('Low', 'Medium', 'High')),
  dependency text not null default '',
  comments jsonb not null default '[]'::jsonb,
  checklist jsonb not null default '[]'::jsonb,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  primary key (workspace_id, id),
  foreign key (workspace_id, channel_id) references public.channels(workspace_id, id) on delete cascade
);

create table if not exists public.events (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  id text not null,
  channel_id text not null,
  title text not null,
  event_type text not null check (event_type in ('meeting', 'deadline', 'milestone', 'leave', 'reminder')),
  event_date date not null,
  event_time text not null,
  recurrence text not null default 'Does not repeat',
  visibility text not null check (visibility in ('project', 'private', 'management')),
  owner_key text not null,
  owner_id uuid references auth.users(id),
  participant_keys text[] not null default '{}'::text[],
  participant_ids uuid[] not null default '{}'::uuid[],
  reminder text not null default 'None',
  checklist jsonb not null default '[]'::jsonb,
  comments jsonb not null default '[]'::jsonb,
  linked_task_id text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  primary key (workspace_id, id),
  foreign key (workspace_id, channel_id) references public.channels(workspace_id, id) on delete cascade
);

create table if not exists public.messages (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  id text not null,
  conversation_key text not null,
  channel_id text,
  dm_members uuid[] not null default '{}'::uuid[],
  author_key text not null,
  author_id uuid references auth.users(id),
  author_name text not null,
  author_initials text not null,
  author_color text not null,
  body text not null,
  sent_label text not null,
  reactions jsonb not null default '[]'::jsonb,
  replies jsonb not null default '[]'::jsonb,
  sent_at timestamptz not null default now(),
  primary key (workspace_id, id),
  foreign key (workspace_id, channel_id) references public.channels(workspace_id, id) on delete cascade
);

create or replace function public.saywork_is_member(target_workspace uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.workspace_members
    where workspace_id = target_workspace and user_id = auth.uid()
  );
$$;

create or replace function public.saywork_has_role(target_workspace uuid, permitted public.saywork_role[])
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.workspace_members
    where workspace_id = target_workspace
      and user_id = auth.uid()
      and role = any(permitted)
  );
$$;

create or replace function public.saywork_can_view_event(
  target_workspace uuid,
  event_visibility text,
  event_owner uuid,
  event_participants uuid[]
)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select public.saywork_is_member(target_workspace)
    and (
      event_visibility = 'project'
      or event_owner = auth.uid()
      or auth.uid() = any(event_participants)
      or public.saywork_has_role(target_workspace, array['admin']::public.saywork_role[])
      or (
        event_visibility = 'management'
        and public.saywork_has_role(target_workspace, array['admin', 'project_manager']::public.saywork_role[])
      )
    );
$$;

create or replace function public.saywork_add_allowed_member(
  target_email text,
  target_role public.saywork_role default 'member'
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  pilot_workspace uuid;
  existing_user auth.users%rowtype;
  member_name text;
begin
  select id into pilot_workspace from public.workspaces where slug = 'saywork';
  if not public.saywork_has_role(pilot_workspace, array['admin']::public.saywork_role[]) then
    raise exception 'Only an Admin can invite pilot members';
  end if;
  insert into public.pilot_allowlist (workspace_id, email, role)
  values (pilot_workspace, lower(trim(target_email)), target_role)
  on conflict (workspace_id, email) do update set role = excluded.role;

  select * into existing_user from auth.users where lower(email) = lower(trim(target_email)) limit 1;
  if existing_user.id is not null then
    member_name := coalesce(
      nullif(existing_user.raw_user_meta_data ->> 'display_name', ''),
      split_part(existing_user.email, '@', 1)
    );
    insert into public.workspace_members (
      workspace_id, user_id, email, display_name, initials, color, role
    ) values (
      pilot_workspace, existing_user.id, lower(existing_user.email), member_name,
      upper(left(member_name, 2)), '#126777', target_role
    ) on conflict (workspace_id, user_id) do update set role = excluded.role;
  end if;
end;
$$;

create or replace function public.saywork_add_event_comment(
  target_workspace uuid,
  target_event_id text,
  comment_body text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  event_record public.events%rowtype;
begin
  select * into event_record
  from public.events
  where workspace_id = target_workspace and id = target_event_id;
  if not public.saywork_can_view_event(
    event_record.workspace_id, event_record.visibility, event_record.owner_id, event_record.participant_ids
  ) then
    raise exception 'You cannot comment on this event';
  end if;
  update public.events
  set comments = comments || jsonb_build_array(jsonb_build_object(
    'author', auth.uid()::text, 'time', 'Now', 'text', comment_body
  ))
  where workspace_id = target_workspace and id = target_event_id;
end;
$$;

create or replace function public.saywork_add_task_comment(
  target_workspace uuid,
  target_task_id text,
  comment_body text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.saywork_is_member(target_workspace) then
    raise exception 'You cannot comment on this task';
  end if;
  update public.tasks
  set comments = comments || jsonb_build_array(jsonb_build_object(
    'author', auth.uid()::text, 'time', 'Now', 'text', comment_body
  ))
  where workspace_id = target_workspace and id = target_task_id;
end;
$$;

create or replace function public.saywork_protect_message_authorship()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if old.author_id is distinct from auth.uid() and (
    new.body is distinct from old.body
    or new.author_id is distinct from old.author_id
    or new.author_key is distinct from old.author_key
    or new.conversation_key is distinct from old.conversation_key
    or new.channel_id is distinct from old.channel_id
    or new.dm_members is distinct from old.dm_members
  ) then
    raise exception 'Only the author can edit message content';
  end if;
  return new;
end;
$$;

create or replace function public.saywork_protect_assigned_task_fields()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if not public.saywork_has_role(old.workspace_id, array['admin', 'project_manager']::public.saywork_role[])
    and (
      new.title is distinct from old.title
      or new.channel_id is distinct from old.channel_id
      or new.assignee_id is distinct from old.assignee_id
      or new.assignee_key is distinct from old.assignee_key
      or new.due_date is distinct from old.due_date
      or new.priority is distinct from old.priority
      or new.dependency is distinct from old.dependency
    ) then
    raise exception 'Assigned Members may update task progress and collaboration only';
  end if;
  return new;
end;
$$;

drop trigger if exists saywork_protect_message_content on public.messages;
create trigger saywork_protect_message_content
  before update on public.messages
  for each row execute function public.saywork_protect_message_authorship();

drop trigger if exists saywork_protect_task_fields on public.tasks;
create trigger saywork_protect_task_fields
  before update on public.tasks
  for each row execute function public.saywork_protect_assigned_task_fields();

create or replace function public.saywork_on_auth_user_created()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  invited public.pilot_allowlist%rowtype;
  member_name text;
begin
  select * into invited
  from public.pilot_allowlist
  where lower(email) = lower(new.email)
  limit 1;

  if invited.workspace_id is not null then
    member_name := coalesce(
      nullif(new.raw_user_meta_data ->> 'display_name', ''),
      split_part(new.email, '@', 1)
    );
    insert into public.workspace_members (
      workspace_id, user_id, email, display_name, initials, color, role
    ) values (
      invited.workspace_id,
      new.id,
      lower(new.email),
      member_name,
      upper(left(member_name, 2)),
      '#126777',
      invited.role
    ) on conflict (workspace_id, user_id) do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists saywork_create_member_after_signup on auth.users;
create trigger saywork_create_member_after_signup
  after insert on auth.users
  for each row execute function public.saywork_on_auth_user_created();

alter table public.workspaces enable row level security;
alter table public.pilot_allowlist enable row level security;
alter table public.workspace_members enable row level security;
alter table public.channels enable row level security;
alter table public.tasks enable row level security;
alter table public.events enable row level security;
alter table public.messages enable row level security;

create policy "members can read their workspace"
  on public.workspaces for select
  using (public.saywork_is_member(id));

create policy "admins manage pilot allowlist"
  on public.pilot_allowlist for all
  using (public.saywork_has_role(workspace_id, array['admin']::public.saywork_role[]))
  with check (public.saywork_has_role(workspace_id, array['admin']::public.saywork_role[]));

create policy "members can view fellow members"
  on public.workspace_members for select
  using (public.saywork_is_member(workspace_id));

create policy "admins update membership roles"
  on public.workspace_members for update
  using (public.saywork_has_role(workspace_id, array['admin']::public.saywork_role[]))
  with check (public.saywork_has_role(workspace_id, array['admin']::public.saywork_role[]));

create policy "members view channels"
  on public.channels for select
  using (public.saywork_is_member(workspace_id));

create policy "managers create channels"
  on public.channels for insert
  with check (public.saywork_has_role(workspace_id, array['admin', 'project_manager']::public.saywork_role[]));

create policy "managers modify channels"
  on public.channels for update
  using (public.saywork_has_role(workspace_id, array['admin', 'project_manager']::public.saywork_role[]))
  with check (public.saywork_has_role(workspace_id, array['admin', 'project_manager']::public.saywork_role[]));

create policy "members view tasks"
  on public.tasks for select
  using (public.saywork_is_member(workspace_id));

create policy "managers create tasks"
  on public.tasks for insert
  with check (public.saywork_has_role(workspace_id, array['admin', 'project_manager']::public.saywork_role[]));

create policy "managers or assignees update tasks"
  on public.tasks for update
  using (
    public.saywork_has_role(workspace_id, array['admin', 'project_manager']::public.saywork_role[])
    or assignee_id = auth.uid()
  )
  with check (
    public.saywork_has_role(workspace_id, array['admin', 'project_manager']::public.saywork_role[])
    or assignee_id = auth.uid()
  );

create policy "authorized members view events"
  on public.events for select
  using (public.saywork_can_view_event(workspace_id, visibility, owner_id, participant_ids));

create policy "managers create all events and members add ordinary events"
  on public.events for insert
  with check (
    public.saywork_has_role(workspace_id, array['admin', 'project_manager']::public.saywork_role[])
    or (
      public.saywork_is_member(workspace_id)
      and owner_id = auth.uid()
      and created_by = auth.uid()
      and visibility in ('project', 'private')
      and event_type in ('meeting', 'leave', 'reminder')
    )
  );

create policy "event owners and managers update events"
  on public.events for update
  using (
    owner_id = auth.uid()
    or public.saywork_has_role(workspace_id, array['admin', 'project_manager']::public.saywork_role[])
  )
  with check (
    public.saywork_has_role(workspace_id, array['admin', 'project_manager']::public.saywork_role[])
    or (
      owner_id = auth.uid()
      and created_by = auth.uid()
      and visibility in ('project', 'private')
      and event_type in ('meeting', 'leave', 'reminder')
    )
  );

create policy "members view accessible conversations"
  on public.messages for select
  using (
    public.saywork_is_member(workspace_id)
    and (channel_id is not null or auth.uid() = any(dm_members))
  );

create policy "members send accessible messages"
  on public.messages for insert
  with check (
    author_id = auth.uid()
    and public.saywork_is_member(workspace_id)
    and (channel_id is not null or auth.uid() = any(dm_members))
  );

create policy "members collaborate on accessible messages"
  on public.messages for update
  using (
    public.saywork_is_member(workspace_id)
    and (channel_id is not null or auth.uid() = any(dm_members))
  )
  with check (
    public.saywork_is_member(workspace_id)
    and (channel_id is not null or auth.uid() = any(dm_members))
  );

insert into public.workspaces (id, slug, name)
values ('11111111-1111-4111-8111-111111111111', 'saywork', 'SAYWork')
on conflict (slug) do nothing;

insert into public.pilot_allowlist (workspace_id, email, role)
values ('11111111-1111-4111-8111-111111111111', 'kaseyfong@saysheji.com', 'admin')
on conflict (workspace_id, email) do update set role = excluded.role;

insert into public.channels (workspace_id, id, name, topic, sort_order) values
  ('11111111-1111-4111-8111-111111111111', 'general', 'general', 'Company updates and shared availability', 1),
  ('11111111-1111-4111-8111-111111111111', 'product-launch', 'product-launch', 'Planning and updates for the Q3 release', 2),
  ('11111111-1111-4111-8111-111111111111', 'design-feedback', 'design-feedback', 'Review work in progress', 3),
  ('11111111-1111-4111-8111-111111111111', 'marketing', 'marketing', 'Campaigns and content', 4),
  ('11111111-1111-4111-8111-111111111111', 'random', 'random', 'Non-work conversation', 5)
on conflict (workspace_id, id) do nothing;

insert into public.tasks (
  workspace_id, id, channel_id, title, assignee_key, due_date, status, priority, dependency, checklist
) values
  ('11111111-1111-4111-8111-111111111111', 't1', 'product-launch', 'Finalize launch timeline', 'sl', '2026-05-26', 'done', 'High', '', '[]'),
  ('11111111-1111-4111-8111-111111111111', 't2', 'product-launch', 'Review brand assets', 'ak', '2026-05-27', 'progress', 'High', 'Finalize launch timeline', '["Verify logo exports","Approve color variants"]'),
  ('11111111-1111-4111-8111-111111111111', 't3', 'product-launch', 'Test onboarding flow', 'jr', '2026-05-28', 'todo', 'Medium', '', '[]'),
  ('11111111-1111-4111-8111-111111111111', 't4', 'design-feedback', 'Approve landing page visuals', 'ak', '2026-05-29', 'todo', 'Medium', '', '[]'),
  ('11111111-1111-4111-8111-111111111111', 't5', 'marketing', 'Prepare launch email', 'pr', '2026-06-02', 'progress', 'High', '', '[]')
on conflict (workspace_id, id) do nothing;

insert into public.events (
  workspace_id, id, channel_id, title, event_type, event_date, event_time, recurrence,
  visibility, owner_key, participant_keys, reminder, checklist, comments
) values
  ('11111111-1111-4111-8111-111111111111', 'e1', 'product-launch', 'Daily launch stand-up', 'meeting', '2026-05-26', '9:00 AM', 'Weekdays', 'project', 'sl', array['ak','sl','jr','mt'], '10 minutes before', '["Share blockers"]', '[]'),
  ('11111111-1111-4111-8111-111111111111', 'e2', 'product-launch', 'Stakeholder launch review', 'meeting', '2026-05-27', '2:00 PM', 'Does not repeat', 'project', 'ak', array['ak','sl','mt'], '30 minutes before', '["Present timeline","Confirm release owner"]', '[{"author":"sl","time":"Yesterday","text":"The final timeline is ready for review."}]'),
  ('11111111-1111-4111-8111-111111111111', 'e3', 'product-launch', 'Q3 release candidate', 'milestone', '2026-05-29', 'All day', 'Does not repeat', 'project', 'sl', array['ak','sl','jr'], '1 day before', '["QA sign-off","Release notes"]', '[]'),
  ('11111111-1111-4111-8111-111111111111', 'e4', 'product-launch', 'Campaign copy freeze', 'deadline', '2026-05-28', '5:00 PM', 'Does not repeat', 'project', 'pr', array['ak','pr'], '1 hour before', '[]', '[]'),
  ('11111111-1111-4111-8111-111111111111', 'e5', 'product-launch', 'Ava unavailable - appointment', 'leave', '2026-05-28', '1:00 PM', 'Does not repeat', 'private', 'ak', array['ak'], 'None', '[]', '[]'),
  ('11111111-1111-4111-8111-111111111111', 'e6', 'product-launch', 'Send beta reminder', 'reminder', '2026-05-26', '4:30 PM', 'Does not repeat', 'project', 'ak', array['ak'], 'At time of event', '[]', '[]'),
  ('11111111-1111-4111-8111-111111111111', 'e7', 'general', 'Leadership monthly planning', 'meeting', '2026-05-27', '11:00 AM', 'Monthly', 'management', 'sl', array['sl','ak'], '30 minutes before', '[]', '[]'),
  ('11111111-1111-4111-8111-111111111111', 'e8', 'design-feedback', 'Design critique', 'meeting', '2026-05-29', '3:00 PM', 'Weekly', 'project', 'mt', array['ak','mt'], '10 minutes before', '[]', '[]')
on conflict (workspace_id, id) do nothing;

insert into public.messages (
  workspace_id, id, conversation_key, channel_id, author_key, author_name,
  author_initials, author_color, body, sent_label, reactions, replies
) values
  ('11111111-1111-4111-8111-111111111111', 'm1', 'channel:product-launch', 'product-launch', 'sl', 'Sarah Lim', 'SL', '#d36a57', 'Morning team! I''ve finalized the launch timeline. Can everyone review their tasks by EOD?', '10:24 AM', '[{"emoji":"👍","count":4,"mine":false},{"emoji":"✅","count":2,"mine":false}]', '[{"author":"jr","time":"10:29 AM","text":"Engineering dates look good from my side."}]'),
  ('11111111-1111-4111-8111-111111111111', 'm2', 'channel:product-launch', 'product-launch', 'jr', 'Jason Reed', 'JR', '#347f94', 'Updated the staging environment with the latest build. Feel free to test the new onboarding flow.', '11:03 AM', '[{"emoji":"🚀","count":3,"mine":false}]', '[]'),
  ('11111111-1111-4111-8111-111111111111', 'm3', 'channel:product-launch', 'product-launch', 'mt', 'Mia Tan', 'MT', '#4c8064', '@Ava Kim, could you review the updated brand assets before the stakeholder sync?', '11:45 AM', '[]', '[]'),
  ('11111111-1111-4111-8111-111111111111', 'g1', 'channel:general', 'general', 'pr', 'Priya Rao', 'PR', '#845b96', 'Welcome to SAYWork. Weekly updates go here every Monday.', '9:12 AM', '[{"emoji":"👋","count":6,"mine":false}]', '[]')
on conflict (workspace_id, id) do nothing;

grant execute on function public.saywork_add_allowed_member(text, public.saywork_role) to authenticated;
grant execute on function public.saywork_add_event_comment(uuid, text, text) to authenticated;
grant execute on function public.saywork_add_task_comment(uuid, text, text) to authenticated;

alter publication supabase_realtime add table public.channels;
alter publication supabase_realtime add table public.tasks;
alter publication supabase_realtime add table public.events;
alter publication supabase_realtime add table public.messages;
