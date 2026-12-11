-- AlterTable
ALTER TABLE "User" ALTER COLUMN "credits" SET DEFAULT 0;

-- AlterTable
ALTER TABLE "Payment" ADD COLUMN     "orderId" TEXT;

-- CreateTable
CREATE TABLE "Pack" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "level" TEXT NOT NULL,
    "tier" TEXT NOT NULL,
    "priceXaf" INTEGER NOT NULL,
    "durationDays" INTEGER NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "Pack_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Order" (
    "id" TEXT NOT NULL,
    "reference" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "packId" TEXT NOT NULL,
    "amountXaf" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "paymentMethod" TEXT NOT NULL DEFAULT 'orange_money',
    "payerPhone" TEXT,
    "paymentReference" TEXT,
    "proofSubmittedAt" TIMESTAMP(3),
    "examDate" DATE,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "paidAt" TIMESTAMP(3),
    "validatedBy" TEXT,

    CONSTRAINT "Order_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Entitlement" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "level" TEXT NOT NULL,
    "tier" TEXT NOT NULL,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "examDate" DATE,
    "revoked" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Entitlement_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Order_reference_key" ON "Order"("reference");

-- CreateIndex
CREATE INDEX "Order_userId_idx" ON "Order"("userId");

-- CreateIndex
CREATE INDEX "Order_status_createdAt_idx" ON "Order"("status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Entitlement_orderId_key" ON "Entitlement"("orderId");

-- CreateIndex
CREATE INDEX "Entitlement_userId_level_expiresAt_idx" ON "Entitlement"("userId", "level", "expiresAt");

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_packId_fkey" FOREIGN KEY ("packId") REFERENCES "Pack"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Entitlement" ADD CONSTRAINT "Entitlement_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Entitlement" ADD CONSTRAINT "Entitlement_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- ── Contraintes ──────────────────────────────────────────────────────────
ALTER TABLE "Pack" ADD CONSTRAINT "Pack_level_check" CHECK ("level" IN ('B1','B2'));
ALTER TABLE "Pack" ADD CONSTRAINT "Pack_tier_check" CHECK ("tier" IN ('essentiel','reussite'));
ALTER TABLE "Order" ADD CONSTRAINT "Order_status_check" CHECK ("status" IN ('pending','paid','refunded','rejected'));
ALTER TABLE "Entitlement" ADD CONSTRAINT "Entitlement_level_check" CHECK ("level" IN ('B1','B2'));

-- Un identifiant de transaction ne peut payer qu'UNE commande.
CREATE UNIQUE INDEX "Order_paymentReference_paid_key"
  ON "Order" (upper("paymentReference"))
  WHERE "status" = 'paid' AND "paymentReference" IS NOT NULL;

-- ── Packs (mêmes valeurs que src/config/packs.ts) ────────────────────────
INSERT INTO "Pack" ("id","name","level","tier","priceXaf","durationDays","active") VALUES
  ('essentiel_b1','Essentiel','B1','essentiel',7500,30,false),
  ('essentiel_b2','Essentiel','B2','essentiel',7500,30,true),
  ('reussite_b1','Réussite','B1','reussite',15000,90,false),
  ('reussite_b2','Réussite','B2','reussite',15000,90,true);

-- ── Droit d'accès ────────────────────────────────────────────────────────
-- L'authentification passe par NextAuth (pas Supabase Auth) : auth.uid()
-- n'existe pas, l'utilisateur est donc un PARAMÈTRE, fourni par le serveur.
-- Les dates Prisma sont des timestamps sans fuseau, en UTC.
CREATE FUNCTION has_active_entitlement(p_user_id text, p_level text)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM "Entitlement" e
    WHERE e."userId" = p_user_id
      AND e."level" = p_level
      AND NOT e."revoked"
      AND (now() AT TIME ZONE 'utc') BETWEEN e."startsAt" AND e."expiresAt"
  );
$$;

-- ── Validation d'une commande (atomique et idempotente) ──────────────────
-- p_validator_id : l'administrateur, ou NULL pour une confirmation vérifiée
-- par le serveur (webhook de paiement). La durée s'ajoute à un accès déjà
-- actif du même niveau : renouveler en avance ne fait perdre aucun jour.
CREATE FUNCTION validate_order(p_order_id text, p_validator_id text)
RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
DECLARE
  v_order "Order"%ROWTYPE;
  v_pack "Pack"%ROWTYPE;
  v_now timestamp(3) := (now() AT TIME ZONE 'utc');
  v_base timestamp(3);
  v_id text;
BEGIN
  IF p_validator_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM "User" WHERE "id" = p_validator_id AND "role" = 'SUPER_ADMIN'
  ) THEN
    RAISE EXCEPTION 'NOT_ADMIN';
  END IF;

  SELECT * INTO v_order FROM "Order" WHERE "id" = p_order_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'ORDER_NOT_FOUND'; END IF;

  IF v_order."status" = 'paid' THEN
    SELECT "id" INTO v_id FROM "Entitlement" WHERE "orderId" = p_order_id;
    RETURN v_id;
  END IF;
  IF v_order."status" = 'refunded' THEN RAISE EXCEPTION 'ORDER_REFUNDED'; END IF;

  SELECT * INTO v_pack FROM "Pack" WHERE "id" = v_order."packId";

  -- Verrou du compte : deux commandes validées en même temps s'enchaînent.
  PERFORM 1 FROM "User" WHERE "id" = v_order."userId" FOR UPDATE;
  SELECT greatest(v_now, coalesce(max("expiresAt"), v_now)) INTO v_base
    FROM "Entitlement"
    WHERE "userId" = v_order."userId" AND "level" = v_pack."level" AND NOT "revoked";

  v_id := 'ent_' || replace(gen_random_uuid()::text, '-', '');
  INSERT INTO "Entitlement" ("id","userId","orderId","level","tier","startsAt","expiresAt","examDate")
  VALUES (v_id, v_order."userId", v_order."id", v_pack."level", v_pack."tier", v_now,
          v_base + make_interval(days => v_pack."durationDays"), v_order."examDate");

  UPDATE "Order"
    SET "status" = 'paid', "paidAt" = v_now, "validatedBy" = coalesce(p_validator_id, 'system')
    WHERE "id" = p_order_id;
  RETURN v_id;
END;
$$;

CREATE FUNCTION reject_order(p_order_id text, p_admin_id text)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM "User" WHERE "id" = p_admin_id AND "role" = 'SUPER_ADMIN') THEN
    RAISE EXCEPTION 'NOT_ADMIN';
  END IF;
  UPDATE "Order" SET "status" = 'rejected', "validatedBy" = p_admin_id
    WHERE "id" = p_order_id AND "status" = 'pending';
  IF NOT FOUND THEN RAISE EXCEPTION 'ORDER_NOT_PENDING'; END IF;
END;
$$;

CREATE FUNCTION refund_order(p_order_id text, p_admin_id text)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM "User" WHERE "id" = p_admin_id AND "role" = 'SUPER_ADMIN') THEN
    RAISE EXCEPTION 'NOT_ADMIN';
  END IF;
  UPDATE "Order" SET "status" = 'refunded', "validatedBy" = p_admin_id
    WHERE "id" = p_order_id AND "status" = 'paid';
  IF NOT FOUND THEN RAISE EXCEPTION 'ORDER_NOT_PAID'; END IF;
  UPDATE "Entitlement" SET "revoked" = true WHERE "orderId" = p_order_id;
END;
$$;

-- ── Verrouillage : seule l'application (rôle propriétaire) lit et écrit ──
DO $$
DECLARE t record;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t.tablename);
  END LOOP;
END $$;

REVOKE ALL ON FUNCTION has_active_entitlement(text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION validate_order(text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION reject_order(text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION refund_order(text, text) FROM PUBLIC;

-- Rôles et stockage propres à Supabase : absents d'une base PostgreSQL de test.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon')
     AND EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated;
    REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon, authenticated;
    REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM anon, authenticated;
    ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon, authenticated;
    ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon, authenticated;
    ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM anon, authenticated;
  END IF;
  IF to_regclass('storage.buckets') IS NOT NULL THEN
    UPDATE storage.buckets SET public = false WHERE id = 'audio';
    DROP POLICY IF EXISTS audio_public_read ON storage.objects;
    DROP POLICY IF EXISTS audio_public_insert ON storage.objects;
    DROP POLICY IF EXISTS audio_public_delete ON storage.objects;
  END IF;
END $$;

-- ── Anciens clients Premium : 7 jours d'Essentiel B2 offerts ─────────────
WITH former AS (
  SELECT u."id" AS user_id FROM "User" u
  WHERE u."plan" = 'PREMIUM' AND u."role" <> 'SUPER_ADMIN'
    AND EXISTS (SELECT 1 FROM "Payment" p WHERE p."userId" = u."id" AND p."status" = 'SUCCESS')
), gifts AS (
  INSERT INTO "Order" ("id","reference","userId","packId","amountXaf","status","paymentMethod","paidAt","validatedBy")
  SELECT 'gift_' || user_id, 'CADEAU-' || upper(right(user_id, 8)), user_id, 'essentiel_b2', 0,
         'paid', 'gift', (now() AT TIME ZONE 'utc'), 'migration'
  FROM former
  RETURNING "id", "userId"
)
INSERT INTO "Entitlement" ("id","userId","orderId","level","tier","startsAt","expiresAt")
SELECT 'ent_' || "id", "userId", "id", 'B2', 'essentiel',
       (now() AT TIME ZONE 'utc'), (now() AT TIME ZONE 'utc') + interval '7 days'
FROM gifts;
