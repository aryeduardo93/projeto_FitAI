alter table public.profiles
add column experience_level text;

update public.profiles
set experience_level = 'beginner'
where experience_level is null;

alter table public.profiles
alter column experience_level set not null,
add constraint profiles_experience_level_check
check (experience_level in ('beginner', 'intermediate', 'advanced'));
