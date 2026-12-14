// Couche de données : Firebase (synchro temps réel) ou mode démo (stockage local).
import { firebaseConfig } from './firebase-config.js';

const SDK = 'https://www.gstatic.com/firebasejs/10.14.1/';

export const LISTES_DEFAUT = [
  { id: 'alimentaire', nom: 'Alimentaire', couleur: '#1E8C4E', ordre: 1 },
  { id: 'bricolage',   nom: 'Bricolage',   couleur: '#D9620B', ordre: 2 },
  { id: 'para',        nom: 'Para',        couleur: '#1D63C9', ordre: 3 },
  { id: 'divers',      nom: 'Divers',      couleur: '#7A4FB0', ordre: 4 },
];
export const COULEURS_SUPP = ['#C0283C', '#0E7C86', '#8A6B12', '#4A5A6B', '#B0347E'];

export const modeDemo = !firebaseConfig.apiKey || firebaseConfig.apiKey === 'A_REMPLACER';

/**
 * Démarre la couche de données.
 * cb.surUtilisateur(user|null), cb.surDonnees({listes, articles}), cb.surErreur(message)
 * Renvoie un objet avec les actions (ajouterArticle, basculer, ...).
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

  const messageErreur = (e) => e.code === 'permission-denied'
    ? "Ce compte Google n'a pas accès à la liste."
    : 'Problème de synchronisation : ' + (e.message || e);
  const signaler = (e) => cb.surErreur(messageErreur(e));

  let desabonnements = [];
  fa.getRedirectResult(auth).catch(signaler);

  fa.onAuthStateChanged(auth, (user) => {
    desabonnements.forEach((f) => f());
    desabonnements = [];
    cb.surUtilisateur(user);
    if (!user) return;

    let listes = null, articles = null, initialise = false;
    const emettre = () => { if (listes && articles) cb.surDonnees({ listes, articles }); };

    desabonnements.push(fs.onSnapshot(fs.collection(db, 'listes'), (snap) => {
      listes = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      // Première utilisation : on crée les 4 listes de base (ids fixes, donc pas de doublon).
      if (listes.length === 0 && !snap.metadata.fromCache && !initialise) {
        initialise = true;
        const b = fs.writeBatch(db);
        LISTES_DEFAUT.forEach(({ id, ...l }) => b.set(fs.doc(db, 'listes', id), l));
        b.commit().catch(signaler);
      }
      emettre();
    }, signaler));

    desabonnements.push(fs.onSnapshot(fs.collection(db, 'articles'), (snap) => {
      articles = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      emettre();
    }, signaler));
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
      lancer(fs.setDoc(ref, { nom, couleur, ordre }));
      return ref.id;
    },
    ajouterArticle: (listeId, nom, quantite) =>
      lancer(fs.addDoc(fs.collection(db, 'articles'), { listeId, nom, quantite, coche: false, creeLe: Date.now() })),
    basculer: (id, coche) =>
      lancer(fs.updateDoc(fs.doc(db, 'articles', id), { coche, cocheLe: coche ? Date.now() : null })),
    supprimerArticle: (id) => lancer(fs.deleteDoc(fs.doc(db, 'articles', id))),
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

/* ===================== Mode démo (sans Firebase) ===================== */
function storeLocal(cb) {
  const CLE = 'courses-demo';
  const lire = () => {
    try { return JSON.parse(localStorage.getItem(CLE)) || null; } catch { return null; }
  };
  let etat = lire() || { listes: LISTES_DEFAUT.map((l) => ({ ...l })), articles: [] };
  const id = () => Math.random().toString(36).slice(2, 10);
  const sauver = () => { localStorage.setItem(CLE, JSON.stringify(etat)); emettre(); };
  const emettre = () => cb.surDonnees({ listes: [...etat.listes], articles: [...etat.articles] });
  window.addEventListener('storage', (e) => { if (e.key === CLE) { etat = lire() || etat; emettre(); } });

  const user = { displayName: 'Mode démo', email: 'données sur cet appareil uniquement' };
  setTimeout(() => { cb.surUtilisateur(user); emettre(); }, 0);

  return {
    async connexion() {},
    async deconnexion() {},
    ajouterListe(nom, couleur, ordre) {
      const nouvelId = id();
      etat.listes.push({ id: nouvelId, nom, couleur, ordre });
      sauver();
      return nouvelId;
    },
    ajouterArticle(listeId, nom, quantite) {
      etat.articles.push({ id: id(), listeId, nom, quantite, coche: false, creeLe: Date.now() }); sauver();
    },
    basculer(aid, coche) {
      const a = etat.articles.find((x) => x.id === aid);
      if (a) { a.coche = coche; a.cocheLe = coche ? Date.now() : null; sauver(); }
    },
    supprimerArticle(aid) { etat.articles = etat.articles.filter((x) => x.id !== aid); sauver(); },
    supprimerArticles(ids) { etat.articles = etat.articles.filter((x) => !ids.includes(x.id)); sauver(); },
    supprimerListe(listeId) {
      etat.listes = etat.listes.filter((l) => l.id !== listeId);
      etat.articles = etat.articles.filter((a) => a.listeId !== listeId);
      sauver();
    },
  };
}
