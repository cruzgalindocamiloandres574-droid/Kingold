-- Use the Wikimedia Commons thumbnails already referenced by the
-- catalogue's source records so the public cards do not render blank artwork.
-- Each image is a still/thumbnail associated with the linked Blender Open Movie.
UPDATE public.movies
SET poster_url = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c0/Big_Buck_Bunny_4K.webm/1280px--Big_Buck_Bunny_4K.webm.jpg'
WHERE upper(title) = 'BIG BUCK BUNNY'
  AND NULLIF(BTRIM(poster_url), '') IS NULL;

UPDATE public.movies
SET poster_url = 'https://upload.wikimedia.org/wikipedia/commons/8/8f/Sintel_poster.jpg'
WHERE upper(title) = 'SINTEL'
  AND NULLIF(BTRIM(poster_url), '') IS NULL;

UPDATE public.movies
SET poster_url = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a5/Spring_-_Blender_Open_Movie.webm/1280px--Spring_-_Blender_Open_Movie.webm.jpg'
WHERE upper(title) = 'SPRING'
  AND NULLIF(BTRIM(poster_url), '') IS NULL;

UPDATE public.movies
SET poster_url = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/74/Sprite_Fright_-_Open_Movie_by_Blender_Studio.webm/1280px--Sprite_Fright_-_Open_Movie_by_Blender_Studio.webm.jpg'
WHERE upper(title) = 'SPRITE FRIGHT'
  AND NULLIF(BTRIM(poster_url), '') IS NULL;
