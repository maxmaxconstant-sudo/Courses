# Courses

Listes de courses synchronisées en temps réel entre téléphone et PC.

## Fonctions
- Listes : Alimentaire, Bricolage, Para, Divers + listes ajoutées (bouton « + Liste »).
- Ajout rapide (champ en bas + Entrée), quantité facultative.
- Toucher un article = coché / décoché. « Vider les articles cochés » pour nettoyer.
- Ajouter un article déjà présent le remet « à prendre » au lieu de créer un doublon.
- Marche hors-ligne (au magasin sans réseau) : tout se resynchronise au retour du réseau.
- Installable sur l'écran d'accueil (PWA).

## Fichiers
| Fichier | Rôle |
|---|---|
| `index.html` | La page |
| `style.css` | Le design |
| `app.js` | L'interface (affichage, boutons) |
| `donnees.js` | Les données : Firebase, ou mode démo local si pas configuré |
| `firebase-config.js` | Identifiants du projet Firebase (pas secrets) |
| `firestore.rules` | Modèle des règles de sécurité (les vraies sont dans la console Firebase) |
| `sw.js` | Service worker : ouverture hors-ligne |
| `manifest.webmanifest`, `icones/` | Nom et icône pour l'écran d'accueil |

## Données (Firestore)
- `listes/{id}` : `nom`, `couleur`, `ordre`
- `articles/{id}` : `listeId`, `nom`, `quantite`, `coche`, `creeLe`, `cocheLe`

## Tester en local
Depuis le dossier du projet : `python -m http.server 5173 --directory applis/courses`, puis ouvrir http://localhost:5173.

## Mise à jour de l'appli
Après une modification, augmenter `VERSION` dans `sw.js` (ex. `courses-v2`) pour que les téléphones récupèrent la nouvelle version.

## Partager avec quelqu'un
Ajouter son adresse Gmail dans la liste des règles Firestore (console Firebase → Firestore → Règles).
