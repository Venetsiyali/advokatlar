-- Ofis manzili rus tilida (rus tilidagi profil, JSON-LD va llms.txt uchun)
ALTER TABLE "LawyerProfile" ADD COLUMN "officeAddressRu" TEXT;

UPDATE "LawyerProfile"
SET "officeAddressRu" = $t$г. Фергана, ул. С. Темура, 43$t$
WHERE slug = 'nasrdinov-tolanboy' AND "officeAddressRu" IS NULL;
