-- RETOUR ARRIÈRE de 20261127090000_admin_access_adjustments (à lancer à la
-- main avec psql, après avoir remis l'ancien code). ATTENTION : supprime le
-- journal des ajustements manuels ; les accès déjà modifiés le restent.
-- Exporter la table avant si une trace est requise :
--   \copy "AccessAdjustment" TO 'access_adjustments.csv' CSV HEADER
BEGIN;
DROP TABLE "AccessAdjustment";
-- DELETE FROM "_prisma_migrations" WHERE migration_name = '20261127090000_admin_access_adjustments';
COMMIT;
