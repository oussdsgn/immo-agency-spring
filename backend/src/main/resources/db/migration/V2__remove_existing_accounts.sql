-- Suppression (une seule fois) des comptes créés avant l’introduction des comptes de test.
-- Les signalements sont liés à leur résident (on delete restrict) : ils sont supprimés d’abord,
-- avec leur historique, leurs messages et leurs photos (on delete cascade).
delete from reports;
delete from users;
