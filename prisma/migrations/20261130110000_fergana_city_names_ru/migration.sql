-- Fargʻona viloyatining asosiy shaharlari: rus tilidagi toʻgʻri nomlar (avval oʻzbek kirill yozuvida edi)
UPDATE "District" d SET "nameRu" = v.name_ru
FROM (VALUES ('fargona-sh', 'г. Фергана'), ('qoqon-sh', 'г. Коканд'), ('margilon-sh', 'г. Маргилан'), ('quvasoy-sh', 'г. Кувасай')) AS v(slug, name_ru),
     "Region" r
WHERE d."regionId" = r.id AND r.slug = 'fargona' AND d.slug = v.slug;
