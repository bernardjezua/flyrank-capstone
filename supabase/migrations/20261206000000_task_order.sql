-- Cards can be reordered by dragging, so the board needs a stored order.
-- Existing rows all start at 0 and keep their creation order (the app sorts by position, then created_at).
alter table public.tasks add column if not exists position int not null default 0;
