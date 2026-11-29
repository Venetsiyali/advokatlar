-- Advokat Nasrdinov Toʻlanboʻy Baxtiyor oʻgʻli ("MAXLEGAL AND JUSTICE", maxjustice.uz) platformaga qoʻshiladi.
-- Admin qarori: tasdiqlangan, butun Oʻzbekiston boʻylab xizmat koʻrsatadi, ochiq kontaktlari profil sahifasida.
-- Takror ishga tushsa ham xavfsiz: shu raqamli foydalanuvchi yoki profili boʻlsa — yangilanadi.
DO $mig$
DECLARE
  uid text;
  lid text;
  rid text;
  did text;
BEGIN
  SELECT id INTO rid FROM "Region" WHERE slug = 'fargona';
  SELECT id INTO did FROM "District" WHERE "regionId" = rid AND slug = 'fargona-sh';

  SELECT id INTO uid FROM "User" WHERE phone = '+998770181402';
  IF uid IS NULL THEN
    uid := 'usr_nasrdinov_tolanboy';
    INSERT INTO "User" (id, role, phone, name, locale, "isBlocked", "createdAt", "updatedAt")
    VALUES (uid, 'LAWYER', '+998770181402', $t$Nasrdinov Toʻlanboʻy$t$, 'uz', false, now(), now());
  ELSE
    UPDATE "User" SET role = 'LAWYER', "updatedAt" = now() WHERE id = uid AND role = 'CLIENT';
  END IF;

  SELECT id INTO lid FROM "LawyerProfile" WHERE "userId" = uid;
  IF lid IS NULL THEN
    lid := 'lp_nasrdinov_tolanboy';
    INSERT INTO "LawyerProfile" (id, "userId", slug, "fullName", "experienceYears", status, "createdAt", "updatedAt")
    VALUES (lid, uid, 'nasrdinov-tolanboy', $t$Nasrdinov Toʻlanboʻy Baxtiyor oʻgʻli$t$, 3, 'TASDIQLANGAN', now(), now());
  END IF;

  UPDATE "LawyerProfile" SET
    slug = 'nasrdinov-tolanboy',
    "fullName" = $t$Nasrdinov Toʻlanboʻy Baxtiyor oʻgʻli$t$,
    "fullNameRu" = $t$Насрдинов Туланбой Бахтиёрович$t$,
    "avatarUrl" = '/lawyers/nasrdinov-tolanboy.jpg',
    bio = $t$Advokat, “MAXLEGAL AND JUSTICE” advokatlik byurosi asoschisi (Fargʻona shahri).

Ichki ishlar vazirligi Akademiyasi magistraturasini tamomlagan. Ichki ishlar organlarining tergov boʻlinmalarida tergovchi boʻlib ishlagan: jinoiy ishlarni tergov qilish, dalillar toʻplash va protsessual hujjatlarni rasmiylashtirish boʻyicha amaliy tajribaga ega. Bu tajriba endi himoya tomoni manfaatlari uchun ishlatiladi.

Oʻzbekiston Respublikasi Advokatlar palatasi aʼzosi, advokatlik litsenziyasiga ega. Jinoiy, maʼmuriy, fuqarolik, iqtisodiy, soliq, oilaviy, mehnat va meros ishlari boʻyicha mijozlar manfaatini himoya qiladi, tadbirkorlarga huquqiy yordam koʻrsatadi.

Butun Oʻzbekiston boʻylab maslahat beradi, onlayn ham. Birinchi konsultatsiya bepul.$t$,
    "bioRu" = $t$Адвокат, основатель адвокатского бюро «MAXLEGAL AND JUSTICE» (г. Фергана).

Окончил магистратуру Академии МВД. Работал следователем в следственных подразделениях органов внутренних дел: имеет практический опыт расследования уголовных дел, сбора доказательств и оформления процессуальных документов. Сегодня этот опыт работает в интересах защиты.

Член Палаты адвокатов Республики Узбекистан, имеет лицензию адвоката. Защищает интересы доверителей по уголовным, административным, гражданским, экономическим, налоговым, семейным, трудовым и наследственным делам, оказывает правовую помощь предпринимателям.

Консультирует по всему Узбекистану, в том числе онлайн. Первая консультация бесплатная.$t$,
    education = $t$Ichki ishlar vazirligi Akademiyasi (magistratura)$t$,
    workplace = $t$“MAXLEGAL AND JUSTICE” advokatlik byurosi$t$,
    languages = ARRAY['uz', 'ru'],
    "licenseNumber" = 'L70665018',
    "licenseVerified" = true,
    status = 'TASDIQLANGAN',
    "rejectReason" = NULL,
    "regionId" = rid,
    "districtId" = did,
    "servesAllRegions" = true,
    "searchText" = $t$nasrdinov tolanboy baxtiyor ogli tolanboy nasrdinov tulanboy nasrdinov tolanbuy tulanbuy насрдинов тўланбўй бахтиёр ўғли тўланбой туланбой насрдинов туланбой бахтиёрович maxlegal and justice imperium legal solutions maxjustice advokat fargona адвокат фергана фарғона$t$,
    "publicPhone" = '+998770181402',
    "publicEmail" = 'tolanboy@maxjustice.uz',
    website = 'https://maxjustice.uz',
    "telegramUsername" = 'Maxjusticebot',
    "officeAddress" = $t$Fargʻona shahri, S. Temur koʻchasi, 43-uy$t$,
    "sameAs" = ARRAY['https://maxjustice.uz', 'https://www.linkedin.com/in/nasrdinov'],
    "updatedAt" = now()
  WHERE id = lid;

  INSERT INTO "LawyerSpecialization" ("lawyerId", "specializationId")
  SELECT lid, s.id FROM "Specialization" s
  WHERE s.slug IN ('jinoiy', 'fuqarolik', 'iqtisodiy', 'mamuriy', 'soliq', 'oilaviy', 'mehnat', 'meros')
  ON CONFLICT DO NOTHING;

  -- Murojaatlarni qabul qilishi uchun faol obuna (1 yil; admin panelda oʻzgartiriladi)
  INSERT INTO "Subscription" (id, "lawyerId", status, "startsAt", "endsAt", "updatedAt")
  VALUES ('sub_nasrdinov_tolanboy', lid, 'FAOL', now(), now() + interval '365 days', now())
  ON CONFLICT ("lawyerId") DO UPDATE SET status = 'FAOL', "endsAt" = GREATEST("Subscription"."endsAt", now() + interval '365 days'), "updatedAt" = now();
END
$mig$;
