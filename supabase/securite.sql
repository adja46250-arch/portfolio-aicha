-- =========================================================
-- SÉCURITÉ : renforcements (à exécuter une fois dans Supabase > SQL Editor)
-- =========================================================

-- Anti-flood des témoignages : le formulaire public ne peut pas être utilisé
-- pour envoyer des centaines de faux avis d'un coup.
-- Au-delà de 5 témoignages en 10 minutes (tous visiteurs confondus), Supabase refuse.
create or replace function public.limit_testimonials()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (
    select count(*) from public.testimonials
    where created_at > now() - interval '10 minutes'
  ) >= 5 then
    raise exception 'Trop de témoignages envoyés en peu de temps, réessaie plus tard.';
  end if;
  return new;
end;
$$;

drop trigger if exists testimonials_rate_limit on public.testimonials;
create trigger testimonials_rate_limit
before insert on public.testimonials
for each row execute function public.limit_testimonials();

-- La fonction ne doit pas être appelable directement depuis l'API publique.
revoke all on function public.limit_testimonials() from public, anon, authenticated;
