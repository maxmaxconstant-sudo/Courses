// Couche de données : Firebase (synchro temps réel) ou mode démo (stockage local).
//
// Deux rôles :
//  - « proprio » : voit et gère toutes les listes (défini dans les règles Firestore).
//  - « invite »  : ne voit que les listes dont le champ `partage` contient son adresse.
// Chaque article recopie le champ `partage` de sa liste : c'est ce qui permet à Firestore
// de n'envoyer à l'invitée que les articles des listes partagées avec elle.
import { firebaseConfig } from './firebase-config.js';

const SDK = 'https://www.gstatic.com/firebasejs/10.14.1/';
const parametreDemo = new URLSearchParams(location.search).get('demo');

export const LISTES_DEFAUT = [
  { id: 'alimentaire', nom: 'Courses',   couleur: '#1E8C4E', ordre: 1 },
  { id: 'bricolage',   nom: 'Bricolage', couleur: '#D9620B', ordre: 2 },
  { id: 'para',        nom: 'Para',      couleur: '#1D63C9', ordre: 3 },
  { id: 'divers',      nom: 'Divers',    couleur: '#7A4FB0', ordre: 4 },
];
export const COULEURS_SUPP = ['#C0283C', '#0E7C86', '#8A6B12', '#4A5A6B', '#B0347E'];

export const modeDemo = parametreDemo !== null || !firebaseConfig.apiKey || firebaseConfig.apiKey === 'A_REMPLACER';

/**
 * Démarre la couche de données.
 * cb.surUtilisateur(user|null), cb.surRole('proprio'|'invite'),
 * cb.surDonnees({listes, articles}), cb.surErreur(message)
 */
export function demarrer(cb) {
  return modeDemo ? storeLocal(cb) : storeFirebase(cb);
}

/* ===================== Firebase ===================== */
async function storeFirebase(cb) {
  const [appMod, fa, fs] = await Promise.all([
    import(SDK + 'firebase-app.js'),
    import(SDK + 'firebase-auth.js'),
    import(SDK + 'firebase-firestore.js'),
  ]);
  const app = appMod.initializeApp(firebaseConfig);
  const auth = fa.getAuth(app);
  // Cache local persistant : l'appli marche hors-ligne et resynchronise au retour du réseau.
  const db = fs.initializeFirestore(app, {
    localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }),
  });

  const signaler = (e) => cb.surErreur(e.code === 'permission-denied'
    ? "Action refusée : ce compte n'a pas les droits nécessaires."
    : 'Problème de synchronisation : ' + (e.message || e));

  let desabonnements = [];
  const arreter = () => { desabonnements.forEach((f) => f()); desabonnements = []; };
  fa.getRedirectResult(auth).catch(signaler);

  fa.onAuthStateChanged(auth, (user) => {
    arreter();
    cb.surUtilisateur(user);
    if (!user) return;

    const email = (user.email || '').toLowerCase();
    const cleRole = 'courses-role-' + user.uid;
    let roleActuel = null;

    const ecouter = (role) => {
      arreter();
      roleActuel = role;
      cb.surRole(role);
      let listes = null, articles = null, initialise = false;
      const emettre = () => { if (listes && articles) cb.surDonnees({ listes, articles }); };
      const requete = (nom) => role === 'proprio'
        ? fs.collection(db, nom)
        : fs.query(fs.collection(db, nom), fs.where('partage', 'array-contains', email));
      const surErreur = (e) => {
        // Pas le droit de tout lire : ce compte est un invité.
        if (e.code === 'permission-denied' && roleActuel === 'proprio') {
          localStorage.setItem(cleRole, 'invite');
          ecouter('invite');
        } else {
          signaler(e);
        }
      };

      desabonnements.push(fs.onSnapshot(requete('listes'), (snap) => {
        listes = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        // Première utilisation : on crée les 4 listes de base (ids fixes, donc pas de doublon).
        if (role === 'proprio' && listes.length === 0 && !snap.metadata.fromCache && !initialise) {
          initialise = true;
          const b = fs.writeBatch(db);
          LISTES_DEFAUT.forEach(({ id, ...l }) => b.set(fs.doc(db, 'listes', id), { ...l, partage: [] }));
          b.commit().catch(signaler);
        }
        emettre();
      }, surErreur));

      desabonnements.push(fs.onSnapshot(requete('articles'), (snap) => {
        articles = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        emettre();
      }, surErreur));
    };

    ecouter(localStorage.getItem(cleRole) || 'proprio');
  });

  // Les écritures sont appliquées tout de suite en local ; on n'attend pas le serveur.
  const lancer = (p) => { p.catch(signaler); };

  return {
    async connexion() {
      const fournisseur = new fa.GoogleAuthProvider();
      try {
        await fa.signInWithPopup(auth, fournisseur);
      } catch (e) {
        if (['auth/popup-blocked', 'auth/operation-not-supported-in-this-environment'].includes(e.code)) {
          await fa.signInWithRedirect(auth, fournisseur);
        } else if (!['auth/popup-closed-by-user', 'auth/cancelled-popup-request'].includes(e.code)) {
          throw e;
        }
      }
    },
    deconnexion: () => fa.signOut(auth),
    ajouterListe(nom, couleur, ordre) {
      const ref = fs.doc(fs.collection(db, 'listes'));
      lancer(fs.setDoc(ref, { nom, couleur, ordre, partage: [] }));
      return ref.id;
    },
    renommerListe: (listeId, nom) => lancer(fs.updateDoc(fs.doc(db, 'listes', listeId), { nom })),
    // Change les personnes avec qui la liste est partagée, et recopie sur tous ses articles.
    partagerListe(listeId, partage, idsArticles) {
      const b = fs.writeBatch(db);
      b.update(fs.doc(db, 'listes', listeId), { partage });
      idsArticles.forEach((id) => b.update(fs.doc(db, 'articles', id), { partage }));
      lancer(b.commit());
    },
    ajouterArticle: (listeId, nom, quantite, partage) =>
      lancer(fs.addDoc(fs.collection(db, 'articles'),
        { listeId, nom, quantite, coche: false, creeLe: Date.now(), partage })),
    basculer: (id, coche) =>
      lancer(fs.updateDoc(fs.doc(db, 'articles', id), { coche, cocheLe: coche ? Date.now() : null })),
    supprimerArticle: (id) => lancer(fs.deleteDoc(fs.doc(db, 'articles', id))),
    // Tri par rayon : affichage synchronisé (champ de la liste) et rayon choisi à la main.
    trierListe: (listeId, parRayon) => lancer(fs.updateDoc(fs.doc(db, 'listes', listeId), { parRayon })),
    changerRayon: (id, rayon) => lancer(fs.updateDoc(fs.doc(db, 'articles', id), { rayon })),
    // La liste retient le rayon choisi pour ce nom d'article, pour les prochaines fois.
    apprendreRayon: (listeId, cle, rayon) =>
      lancer(fs.updateDoc(fs.doc(db, 'listes', listeId), new fs.FieldPath('rayons', cle), rayon)),
    supprimerArticles(ids) {
      const b = fs.writeBatch(db);
      ids.forEach((id) => b.delete(fs.doc(db, 'articles', id)));
      lancer(b.commit());
    },
    supprimerListe(listeId, idsArticles) {
      const b = fs.writeBatch(db);
      idsArticles.forEach((id) => b.delete(fs.doc(db, 'articles', id)));
      b.delete(fs.doc(db, 'listes', listeId));
      lancer(b.commit());
    },
  };
}

/* ===================== Mode démo (sans Firebase) =====================
   ?demo          → vue propriétaire
   ?demo=invite   → vue invitée (seulement les listes partagées) */
function storeLocal(cb) {
  const CLE = 'courses-demo';
  const role = parametreDemo === 'invite' ? 'invite' : 'proprio';
  const lire = () => {
    try { return JSON.parse(localStorage.getItem(CLE)) || null; } catch { return null; }
  };
  let etat = lire() || { listes: LISTES_DEFAUT.map((l) => ({ ...l, partage: [] })), articles: [] };
  const id = () => Math.random().toString(36).slice(2, 10);
  const visible = (x) => role === 'proprio' || (x.partage || []).length > 0;
  const emettre = () => cb.surDonnees({ listes: etat.listes.filter(visible), articles: etat.articles.filter(visible) });
  const sauver = () => { localStorage.setItem(CLE, JSON.stringify(etat)); emettre(); };
  window.addEventListener('storage', (e) => { if (e.key === CLE) { etat = lire() || etat; emettre(); } });

  const user = { displayName: role === 'invite' ? 'Démo invitée' : 'Mode démo', email: 'données sur cet appareil uniquement' };
  setTimeout(() => { cb.surUtilisateur(user); cb.surRole(role); emettre(); }, 0);

  return {
    async connexion() {},
    async deconnexion() {},
    ajouterListe(nom, couleur, ordre) {
      const nouvelId = id();
      etat.listes.push({ id: nouvelId, nom, couleur, ordre, partage: [] });
      sauver();
      return nouvelId;
    },
    renommerListe(listeId, nom) {
      const l = etat.listes.find((x) => x.id === listeId);
      if (l) { l.nom = nom; sauver(); }
    },
    partagerListe(listeId, partage) {
      etat.listes.filter((l) => l.id === listeId).forEach((l) => { l.partage = partage; });
      etat.articles.filter((a) => a.listeId === listeId).forEach((a) => { a.partage = partage; });
      sauver();
    },
    ajouterArticle(listeId, nom, quantite, partage) {
      etat.articles.push({ id: id(), listeId, nom, quantite, coche: false, creeLe: Date.now(), partage }); sauver();
    },
    basculer(aid, coche) {
      const a = etat.articles.find((x) => x.id === aid);
      if (a) { a.coche = coche; a.cocheLe = coche ? Date.now() : null; sauver(); }
    },
    supprimerArticle(aid) { etat.articles = etat.articles.filter((x) => x.id !== aid); sauver(); },
    trierListe(listeId, parRayon) {
      const l = etat.listes.find((x) => x.id === listeId);
      if (l) { l.parRayon = parRayon; sauver(); }
    },
    changerRayon(aid, rayon) {
      const a = etat.articles.find((x) => x.id === aid);
      if (a) { a.rayon = rayon; sauver(); }
    },
    apprendreRayon(listeId, cle, rayon) {
      const l = etat.listes.find((x) => x.id === listeId);
      if (l) { l.rayons = { ...(l.rayons || {}), [cle]: rayon }; sauver(); }
    },
    supprimerArticles(ids) { etat.articles = etat.articles.filter((x) => !ids.includes(x.id)); sauver(); },
    supprimerListe(listeId) {
      etat.listes = etat.listes.filter((l) => l.id !== listeId);
      etat.articles = etat.articles.filter((a) => a.listeId !== listeId);
      sauver();
    },
  };
}
