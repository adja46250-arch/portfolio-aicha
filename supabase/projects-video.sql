-- =========================================================
-- VIDÉO DES PROJETS
-- À exécuter une seule fois dans Supabase > SQL Editor.
-- =========================================================

-- 1. Nouvelle colonne : lien de la vidéo de présentation du projet
alter table public.projects add column if not exists video text;

-- 2. Bucket public pour les vidéos.
--    Supabase refuse lui-même tout fichier qui n'est pas une vidéo MP4 ou WebM,
--    ou qui dépasse 50 Mo (même si quelqu'un contourne le formulaire).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('project-videos', 'project-videos', true, 52428800, array['video/mp4', 'video/webm'])
on conflict (id) do update
set public = true,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- 3. Seul TON compte peut envoyer, remplacer ou supprimer une vidéo.
--    La lecture est publique (bucket public), pour que les visiteurs voient les vidéos.
drop policy if exists "videos_admin_insert" on storage.objects;
drop policy if exists "videos_admin_update" on storage.objects;
drop policy if exists "videos_admin_delete" on storage.objects;

create policy "videos_admin_insert"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'project-videos'
  and auth.uid() = 'cecb2e8e-571b-4e2f-bc2e-30e2a5870f37'::uuid
);

create policy "videos_admin_update"
on storage.objects for update to authenticated
using (
  bucket_id = 'project-videos'
  and auth.uid() = 'cecb2e8e-571b-4e2f-bc2e-30e2a5870f37'::uuid
);

create policy "videos_admin_delete"
on storage.objects for delete to authenticated
using (
  bucket_id = 'project-videos'
  and auth.uid() = 'cecb2e8e-571b-4e2f-bc2e-30e2a5870f37'::uuid
);

-- 4. Quand un projet reçoit une vidéo, l'admin efface ses captures du bucket des images.
--    Seul TON compte peut supprimer des images.
drop policy if exists "images_admin_delete" on storage.objects;
create policy "images_admin_delete"
on storage.objects for delete to authenticated
using (
  bucket_id = 'project-images'
  and auth.uid() = 'cecb2e8e-571b-4e2f-bc2e-30e2a5870f37'::uuid
);
