# Courses

Listes de courses synchronisées en temps réel entre téléphone et PC.

## Fonctions
- Listes : Courses, Bricolage, Para, Divers + listes ajoutées (bouton « + Liste »). Renommer une liste depuis le menu « ⋯ ».
- Partage liste par liste : une personne invitée ne voit que les listes partagées avec elle.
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
- `listes/{id}` : `nom`, `couleur`, `ordre`, `partage` (adresses des invités)
- `articles/{id}` : `listeId`, `nom`, `quantite`, `coche`, `creeLe`, `cocheLe`, `partage` (copie de celui de la liste)

Le champ `partage` est recopié sur chaque article : c'est ce qui permet à Firestore de n'envoyer
à une personne invitée que les articles de ses listes. Le propriétaire est désigné dans les règles.

## Tester en local
Depuis le dossier du projet : `python -m http.server 5173 --directory applis/courses`, puis ouvrir :
- http://localhost:5173/?demo : mode démo, vue propriétaire (données locales) ;
- http://localhost:5173/?demo=invite : mode démo, vue invitée (seulement les listes partagées).

## Mise à jour de l'appli
Après une modification : augmenter `VERSION` dans `sw.js` (ex. `courses-v4`) **et** le `?v=` de `app.js` et `style.css` dans `index.html`. L'appli se recharge alors toute seule sur les téléphones.

## Partager avec quelqu'un
Dans l'appli (compte propriétaire) : menu « ⋯ » de la liste → « Partager » → son adresse Gmail.
Pas besoin de toucher aux règles Firestore.
