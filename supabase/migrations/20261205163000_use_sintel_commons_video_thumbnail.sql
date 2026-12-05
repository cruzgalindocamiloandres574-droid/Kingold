-- Use a Commons thumbnail generated from the same CC BY 3.0 Sintel video
-- file already recorded as the title's rights evidence. Avoid a separate
-- poster asset whose own license was not independently established.
UPDATE public.movies
SET poster_url = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f1/Sintel_movie_4K.webm/1280px-Sintel_movie_4K.webm.jpg'
WHERE upper(title) = 'SINTEL'
  AND catalog_source = 'https://durian.blender.org/sharing/';
