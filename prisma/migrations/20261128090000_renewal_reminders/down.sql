-- RETOUR ARRIÈRE de 20261128090000_renewal_reminders (à lancer à la main avec
-- psql, après avoir remis l'ancien code). Supprime la trace des relances
-- envoyées : en réappliquant la migration, certaines pourraient repartir.
BEGIN;
DROP TABLE "RenewalReminder";
-- DELETE FROM "_prisma_migrations" WHERE migration_name = '20261128090000_renewal_reminders';
COMMIT;
