ALTER TABLE public.properties
  ADD COLUMN IF NOT EXISTS property_type TEXT;

UPDATE public.properties
SET property_type = 'house'
WHERE property_type IS NULL
   OR BTRIM(property_type) = ''
   OR property_type NOT IN (
     'condo',
     'house',
     'townhouse',
     'apartment',
     'commercial',
     'land'
   );

ALTER TABLE public.properties
  ALTER COLUMN property_type SET DEFAULT 'house',
  ALTER COLUMN property_type SET NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'properties_property_type_check'
      AND conrelid = 'public.properties'::regclass
  ) THEN
    ALTER TABLE public.properties
      ADD CONSTRAINT properties_property_type_check
      CHECK (
        property_type IN (
          'condo',
          'house',
          'townhouse',
          'apartment',
          'commercial',
          'land'
        )
      );
  END IF;
END
$$;
