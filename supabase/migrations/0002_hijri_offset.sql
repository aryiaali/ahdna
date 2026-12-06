-- تعديل التاريخ الهجري حسب رؤية الهلال عندكم (يتشارك بين أعضاء الحلقة)
-- 0 = أم القرى، -1 = الشهر عندكم يبدأ بعده بيوم، +1 = قبله بيوم
alter table public.circles
  add column hijri_offset smallint not null default 0 check (hijri_offset between -2 and 2);

revoke update on public.circles from authenticated;
grant update (name, hijri_offset) on public.circles to authenticated;
