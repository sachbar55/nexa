-- ============================================================
-- Hiraf Marketplace — Demo Seed Data
-- Loaded automatically by docker-compose on first run
-- ============================================================

-- Admin user (email: admin@hiraf.ma  password: Admin123!)
INSERT INTO users (id, email, password_hash, nom, prenom, role, phone) VALUES
  (gen_random_uuid(), 'admin@hiraf.ma',
   '$2a$12$K5G9dWfKJAEbqVgzjLFmbuV0sVGBFVPWPrOZ29dAfE5G5GJPfx0uK',
   'Hiraf', 'Admin', 'admin', '+212600000000')
ON CONFLICT DO NOTHING;

-- Demo artisan users
INSERT INTO users (id, email, password_hash, nom, prenom, role, phone) VALUES
  ('11111111-0000-0000-0000-000000000001', 'karim.benali@demo.hiraf.ma',
   '$2a$12$K5G9dWfKJAEbqVgzjLFmbuV0sVGBFVPWPrOZ29dAfE5G5GJPfx0uK',
   'Benali', 'Karim', 'artisan', '+212661000001'),
  ('11111111-0000-0000-0000-000000000002', 'youssef.idrissi@demo.hiraf.ma',
   '$2a$12$K5G9dWfKJAEbqVgzjLFmbuV0sVGBFVPWPrOZ29dAfE5G5GJPfx0uK',
   'Idrissi', 'Youssef', 'artisan', '+212661000002'),
  ('11111111-0000-0000-0000-000000000003', 'fatima.ouali@demo.hiraf.ma',
   '$2a$12$K5G9dWfKJAEbqVgzjLFmbuV0sVGBFVPWPrOZ29dAfE5G5GJPfx0uK',
   'Ouali', 'Fatima', 'artisan', '+212661000003'),
  ('11111111-0000-0000-0000-000000000004', 'mohammed.tazi@demo.hiraf.ma',
   '$2a$12$K5G9dWfKJAEbqVgzjLFmbuV0sVGBFVPWPrOZ29dAfE5G5GJPfx0uK',
   'Tazi', 'Mohammed', 'artisan', '+212661000004'),
  ('11111111-0000-0000-0000-000000000005', 'amine.berrada@demo.hiraf.ma',
   '$2a$12$K5G9dWfKJAEbqVgzjLFmbuV0sVGBFVPWPrOZ29dAfE5G5GJPfx0uK',
   'Berrada', 'Amine', 'artisan', '+212661000005')
ON CONFLICT DO NOTHING;

-- Demo client users
INSERT INTO users (id, email, password_hash, nom, prenom, role, phone) VALUES
  ('22222222-0000-0000-0000-000000000001', 'rachid.amrani@demo.hiraf.ma',
   '$2a$12$K5G9dWfKJAEbqVgzjLFmbuV0sVGBFVPWPrOZ29dAfE5G5GJPfx0uK',
   'Amrani', 'Rachid', 'client', '+212661100001'),
  ('22222222-0000-0000-0000-000000000002', 'nadia.chraibi@demo.hiraf.ma',
   '$2a$12$K5G9dWfKJAEbqVgzjLFmbuV0sVGBFVPWPrOZ29dAfE5G5GJPfx0uK',
   'Chraibi', 'Nadia', 'client', '+212661100002'),
  ('22222222-0000-0000-0000-000000000003', 'ali.mansouri@demo.hiraf.ma',
   '$2a$12$K5G9dWfKJAEbqVgzjLFmbuV0sVGBFVPWPrOZ29dAfE5G5GJPfx0uK',
   'Mansouri', 'Ali', 'client', '+212661100003')
ON CONFLICT DO NOTHING;

-- Artisan profiles
INSERT INTO artisans (id, user_id, cin_verified, metier, ville, note_moyenne, nb_missions, tarif, disponibilite, bio_ia) VALUES
  ('33333333-0000-0000-0000-000000000001', '11111111-0000-0000-0000-000000000001',
   TRUE, 'Plombier', 'Casablanca', 4.8, 47, 250, TRUE,
   'Spécialiste plomberie sanitaire et chauffage, 8 ans d''expérience. Ponctualité et devis respectés — 4.8/5 sur 47 missions.'),
  ('33333333-0000-0000-0000-000000000002', '11111111-0000-0000-0000-000000000002',
   TRUE, 'Électricien', 'Casablanca', 4.6, 32, 300, TRUE,
   'Électricien certifié, installations résidentielles et commerciales. Expertise domotique — 4.6/5 sur 32 missions.'),
  ('33333333-0000-0000-0000-000000000003', '11111111-0000-0000-0000-000000000003',
   TRUE, 'Peintre', 'Marrakech', 4.9, 61, 180, TRUE,
   'Peintre décoratrice spécialisée tadelakt et finitions premium. Travaux livrés dans les délais — 4.9/5 sur 61 missions.'),
  ('33333333-0000-0000-0000-000000000004', '11111111-0000-0000-0000-000000000004',
   TRUE, 'Maçon', 'Rabat', 4.5, 28, 200, FALSE,
   'Expert rénovation et construction, maîtrise techniques traditionnelles et modernes — 4.5/5 sur 28 missions.'),
  ('33333333-0000-0000-0000-000000000005', '11111111-0000-0000-0000-000000000005',
   FALSE, 'Climatisation', 'Agadir', 4.7, 38, 350, TRUE, NULL)
ON CONFLICT DO NOTHING;

-- Client profiles
INSERT INTO clients (id, user_id, ville) VALUES
  ('44444444-0000-0000-0000-000000000001', '22222222-0000-0000-0000-000000000001', 'Casablanca'),
  ('44444444-0000-0000-0000-000000000002', '22222222-0000-0000-0000-000000000002', 'Casablanca'),
  ('44444444-0000-0000-0000-000000000003', '22222222-0000-0000-0000-000000000003', 'Marrakech')
ON CONFLICT DO NOTHING;

-- Sample requests
INSERT INTO requests (id, client_id, metier, description, localisation_gps, budget, urgence, statut) VALUES
  ('55555555-0000-0000-0000-000000000001', '44444444-0000-0000-0000-000000000001',
   'Plombier', 'Fuite sous l''évier de la cuisine, besoin d''une réparation rapide.',
   '{"lat": 33.5731, "lng": -7.5898, "adresse": "Maarif, Casablanca"}', 500, TRUE, 'completed'),
  ('55555555-0000-0000-0000-000000000002', '44444444-0000-0000-0000-000000000002',
   'Électricien', 'Tableau électrique à mettre aux normes, appartement 3 pièces.',
   '{"lat": 33.5892, "lng": -7.6031, "adresse": "Ain Diab, Casablanca"}', 1500, FALSE, 'assigned'),
  ('55555555-0000-0000-0000-000000000003', '44444444-0000-0000-0000-000000000003',
   'Peintre', 'Peinture salon et chambre, environ 60m2. Finition tadelakt pour salle de bain.',
   '{"lat": 31.6295, "lng": -7.9811, "adresse": "Gueliz, Marrakech"}', 3000, FALSE, 'open')
ON CONFLICT DO NOTHING;

-- Sample quotes
INSERT INTO quotes (id, request_id, artisan_id, montant, delai, message, statut) VALUES
  ('66666666-0000-0000-0000-000000000001', '55555555-0000-0000-0000-000000000001',
   '33333333-0000-0000-0000-000000000001', 450, 1,
   'Je peux intervenir demain matin. Remplacement joint + test étanchéité inclus.', 'accepted'),
  ('66666666-0000-0000-0000-000000000002', '55555555-0000-0000-0000-000000000002',
   '33333333-0000-0000-0000-000000000002', 1350, 3,
   'Mise aux normes NFC 15-100, fourniture matériel incluse. Certificat de conformité fourni.', 'accepted'),
  ('66666666-0000-0000-0000-000000000003', '55555555-0000-0000-0000-000000000003',
   '33333333-0000-0000-0000-000000000003', 2800, 4,
   'Peinture mate pour le séjour, tadelakt authentique pour la salle de bain. Photos de mes réalisations disponibles.', 'pending')
ON CONFLICT DO NOTHING;

-- Sample missions
INSERT INTO missions (id, quote_id, statut, date_debut, date_fin, montant_final) VALUES
  ('77777777-0000-0000-0000-000000000001', '66666666-0000-0000-0000-000000000001',
   'completed', '2024-01-10 09:00:00+00', '2024-01-10 12:00:00+00', 450),
  ('77777777-0000-0000-0000-000000000002', '66666666-0000-0000-0000-000000000002',
   'in_progress', '2024-01-15 08:00:00+00', NULL, 1350)
ON CONFLICT DO NOTHING;

-- Sample escrows
INSERT INTO escrows (id, mission_id, montant_bloque, statut, date_liberation) VALUES
  ('88888888-0000-0000-0000-000000000001', '77777777-0000-0000-0000-000000000001',
   450, 'released', '2024-01-10 14:00:00+00'),
  ('88888888-0000-0000-0000-000000000002', '77777777-0000-0000-0000-000000000002',
   1350, 'held', NULL)
ON CONFLICT DO NOTHING;

-- Sample reviews
INSERT INTO reviews (id, mission_id, auteur_id, destinataire_id, note, texte, valide) VALUES
  ('99999999-0000-0000-0000-000000000001', '77777777-0000-0000-0000-000000000001',
   '22222222-0000-0000-0000-000000000001', '11111111-0000-0000-0000-000000000001',
   5, 'Karim est arrivé à l''heure, travail soigné. Robinet remplacé en 30 min. Je recommande !', TRUE)
ON CONFLICT DO NOTHING;

-- Sample anomalies
INSERT INTO anomalies (id, type, niveau, mission_id, detail, action, resolved) VALUES
  (gen_random_uuid(), 'Mission non validée +48h', 'high',
   '77777777-0000-0000-0000-000000000002',
   'Client n''a pas validé la fin de mission depuis 50h.', 'Contacter client', FALSE),
  (gen_random_uuid(), 'Artisan CIN non vérifié', 'medium', NULL,
   'Amine Berrada (Climatisation, Agadir) a 38 missions mais CIN non soumis.',
   'Relancer vérification CIN', FALSE),
  (gen_random_uuid(), 'Zone blanche détectée', 'medium', NULL,
   '8 demandes plomberie à Témara sans artisan disponible cette semaine.',
   'Recruter plombiers Témara', FALSE),
  (gen_random_uuid(), 'Délai 1er devis dépassé', 'low',
   NULL,
   'Demande Marrakech/Peintre sans devis après 28h (objectif < 24h).',
   'Notifier artisans de la zone', FALSE)
ON CONFLICT DO NOTHING;
