-- RETOUR ARRIÈRE de 20261212090000_paywall_packs (à la main, après avoir remis
-- l'ancien code). ATTENTION : efface commandes et droits d'accès. Les
-- verrouillages de sécurité (RLS, droits, stockage) sont conservés.
BEGIN;
DROP FUNCTION refund_order(text, text);
DROP FUNCTION reject_order(text, text);
DROP FUNCTION validate_order(text, text);
DROP FUNCTION has_active_entitlement(text, text);
ALTER TABLE "Payment" DROP COLUMN "orderId";
DROP TABLE "Entitlement";
DROP TABLE "Order";
DROP TABLE "Pack";
ALTER TABLE "User" ALTER COLUMN "credits" SET DEFAULT 2;
-- DELETE FROM "_prisma_migrations" WHERE migration_name = '20261212090000_paywall_packs';
COMMIT;
