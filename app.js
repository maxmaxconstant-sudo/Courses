// Interface de l'appli Courses.
import { demarrer, modeDemo, COULEURS_SUPP } from './donnees.js';
import { RAYONS, rayonParId, deviner, normaliser } from './rayons.js';

const $ = (id) => document.getElementById(id);
const echapper = (t) => String(t ?? '').replace(/[&<>"']/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const COCHE_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const etat = {
  listes: [],
  articles: [],
  active: localStorage.getItem('courses-liste-active') || 'alimentaire',
  role: 'proprio',
  charge: false,
  erreur: '',
};
let store;
const proprio = () => etat.role === 'proprio';

/* ---------- Démarrage ---------- */
(async function init() {
  try {
    store = await demarrer({
      surUtilisateur(user) {
        $('ecran-chargement').hidden = true;
        $('ecran-connexion').hidden = !!user;
        $('ecran-appli').hidden = !user;
        if (user) $('compte').textContent = `Connecté : ${user.displayName || ''} (${user.email || ''})`;
      },
      surRole(role) {
        etat.role = role;
        etat.charge = false;
      },
      surDonnees({ listes, articles }) {
        etat.listes = listes.sort((a, b) => (a.ordre ?? 99) - (b.ordre ?? 99));
        etat.articles = articles;
        etat.charge = true;
        etat.erreur = '';
        rendre();
      },
      surErreur(message) {
        etat.erreur = message;
        $('erreur-connexion').textContent = message;
        rendreBandeau();
      },
    });
  } catch (e) {
    $('ecran-chargement').innerHTML = `<p class="erreur">Impossible de démarrer l'appli. Vérifie ta connexion puis recharge la page.</p>`;
    console.error(e);
  }
})();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  // Quand une nouvelle version de l'appli prend le relais, on recharge la page une fois
  // pour ne jamais mélanger l'ancienne et la nouvelle version.
  const avaitUnControleur = !!navigator.serviceWorker.controller;
  let rechargee = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (avaitUnControleur && !rechargee) { rechargee = true; location.reload(); }
  });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' })
    .then((r) => r.update())
    .catch(() => {});
}
window.addEventListener('online', rendreBandeau);
window.addEventListener('offline', rendreBandeau);

/* ---------- Rendu ---------- */
function listeActive() {
  return etat.listes.find((l) => l.id === etat.active) || etat.listes[0];
}
const articlesDe = (listeId) => etat.articles.filter((a) => a.listeId === listeId);

/* ---------- Tri par rayon ---------- */
// Seulement pour les listes de courses alimentaires (pas Bricolage, Para…).
const triable = (l) => !!l && (l.id === 'alimentaire' || /course|super|march/i.test(l.nom || ''));
// Proprio : réglage synchronisé sur la liste. Invité (pas le droit de modifier la liste) : réglage local.
function parRayon(l) {
  if (proprio()) return !!l.parRayon;
  const local = localStorage.getItem('courses-tri-' + l.id);
  return local === null ? !!l.parRayon : local === '1';
}
// Rayon choisi à la main > rayon retenu par la liste > dictionnaire.
const rayonDe = (a, l) => (rayonParId[a.rayon] && a.rayon) || l.rayons?.[normaliser(a.nom)] || deviner(a.nom);

function rendre() {
  const liste = listeActive();
  const aucune = !liste;
  $('form-ajout').hidden = aucune;

  // Onglets
  $('onglets').innerHTML = etat.listes.map((l) => {
    const nb = etat.articles.filter((a) => a.listeId === l.id && !a.coche).length;
    return `<button type="button" class="onglet" data-liste="${echapper(l.id)}" style="--couleur:${echapper(l.couleur)}"
      aria-current="${l.id === liste?.id}"><span class="pastille"></span>${echapper(l.nom)}${nb ? `<span class="nb">${nb}</span>` : ''}</button>`;
  }).join('') + (proprio()
    ? `<button type="button" class="onglet onglet-ajout" id="btn-nouvelle-liste" aria-label="Nouvelle liste">+ Liste</button>`
    : '');

  if (aucune) {
    $('titre-liste').textContent = 'Courses';
    $('resume-liste').textContent = '';
    $('a-prendre').innerHTML = '';
    $('btn-trier').hidden = true;
    $('pris').innerHTML = '';
    $('bloc-pris').hidden = true;
    $('vide').hidden = false;
    $('vide').textContent = etat.charge
      ? "Aucune liste n'est partagée avec ce compte pour l'instant."
      : 'Chargement…';
    rendreBandeau();
    return;
  }

  etat.active = liste.id;
  document.documentElement.style.setProperty('--c', liste.couleur);

  // Articles
  const articles = articlesDe(liste.id);
  const aPrendre = articles.filter((a) => !a.coche).sort((a, b) => (a.creeLe || 0) - (b.creeLe || 0));
  const pris = articles.filter((a) => a.coche).sort((a, b) => (b.cocheLe || 0) - (a.cocheLe || 0));
  const nbPartage = (liste.partage || []).length;

  $('titre-liste').textContent = liste.nom;
  const resume = aPrendre.length === 0
    ? (pris.length ? 'Tout est pris.' : 'Liste vide.')
    : `${aPrendre.length} à prendre`;
  $('resume-liste').textContent = proprio() && nbPartage
    ? `${resume} Partagée avec ${nbPartage} personne${nbPartage > 1 ? 's' : ''}.`
    : resume;
  const trie = triable(liste) && parRayon(liste);
  $('btn-trier').hidden = !triable(liste) || (!trie && aPrendre.length < 2);
  $('btn-trier').textContent = trie ? "Revenir à l'ordre d'ajout" : 'Trier par rayon';
  $('btn-trier').setAttribute('aria-pressed', trie);
  if (trie) {
    const groupes = new Map(RAYONS.map((r) => [r.id, []]));
    aPrendre.forEach((a) => groupes.get(rayonDe(a, liste)).push(a));
    $('a-prendre').innerHTML = RAYONS.filter((r) => groupes.get(r.id).length).map((r) => `
      <section class="rayon">
        <h2 class="titre-rayon"><span aria-hidden="true">${r.icone}</span> ${echapper(r.nom)} <span class="nb-rayon">${groupes.get(r.id).length}</span></h2>
        <ul class="articles">${groupes.get(r.id).map((a) => ligne(a, true)).join('')}</ul>
      </section>`).join('');
  } else {
    $('a-prendre').innerHTML = aPrendre.length ? `<ul class="articles">${aPrendre.map((a) => ligne(a)).join('')}</ul>` : '';
  }
  $('vide').textContent = "Rien à prendre ici. Ajoute un article en bas de l'écran.";
  $('vide').hidden = aPrendre.length > 0;
  $('bloc-pris').hidden = pris.length === 0;
  $('titre-pris').textContent = `Pris (${pris.length})`;
  $('pris').innerHTML = pris.map((a) => ligne(a)).join('');

  rendreBandeau();
}

function ligne(a, avecRayon = false) {
  const qte = a.quantite ? `<span class="qte">${echapper(a.quantite)}</span>` : '';
  const rayon = avecRayon
    ? `<button type="button" class="btn-rayon" data-rayon="${echapper(a.id)}" aria-label="Changer le rayon de ${echapper(a.nom)}">⇄</button>`
    : '';
  return `<li>
    <button type="button" class="article" data-basculer="${echapper(a.id)}" role="checkbox" aria-checked="${!!a.coche}">
      <span class="case">${COCHE_SVG}</span><span class="nom">${echapper(a.nom)}</span>${qte}
    </button>${rayon}
    <button type="button" class="suppr" data-supprimer="${echapper(a.id)}" aria-label="Supprimer ${echapper(a.nom)}">✕</button>
  </li>`;
}

function rendreBandeau() {
  const b = $('bandeau');
  let texte = '';
  b.classList.toggle('erreur-bandeau', !!etat.erreur);
  if (etat.erreur) texte = etat.erreur;
  else if (!navigator.onLine) texte = 'Hors-ligne : tes changements seront synchronisés au retour du réseau.';
  else if (modeDemo) texte = 'Mode démo : les données restent sur cet appareil.';
  b.textContent = texte;
  b.hidden = !texte;
}

/* ---------- Actions ---------- */
$('btn-connexion').addEventListener('click', async () => {
  $('erreur-connexion').textContent = '';
  try { await store.connexion(); }
  catch (e) { $('erreur-connexion').textContent = 'Connexion impossible : ' + (e.message || e); }
});

$('onglets').addEventListener('click', (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;
  if (btn.id === 'btn-nouvelle-liste') {
    ouvrirDialogueListe('creer');
    return;
  }
  etat.active = btn.dataset.liste;
  localStorage.setItem('courses-liste-active', etat.active);
  rendre();
  btn.scrollIntoView({ inline: 'nearest', block: 'nearest' });
});

$('contenu').addEventListener('click', (e) => {
  const bascule = e.target.closest('[data-basculer]');
  if (bascule) {
    const a = etat.articles.find((x) => x.id === bascule.dataset.basculer);
    if (a) store.basculer(a.id, !a.coche);
    return;
  }
  const suppr = e.target.closest('[data-supprimer]');
  if (suppr) { store.supprimerArticle(suppr.dataset.supprimer); return; }
  const rayon = e.target.closest('[data-rayon]');
  if (rayon) ouvrirChoixRayon(rayon.dataset.rayon);
});

$('btn-trier').addEventListener('click', () => {
  const liste = listeActive();
  if (!liste) return;
  const nouveau = !parRayon(liste);
  if (proprio()) store.trierListe(liste.id, nouveau);
  else { localStorage.setItem('courses-tri-' + liste.id, nouveau ? '1' : '0'); rendre(); }
  window.scrollTo({ top: 0 });
});

/* ----- Changer le rayon d'un article ----- */
let articleRayon = null;
function ouvrirChoixRayon(id) {
  const a = etat.articles.find((x) => x.id === id);
  const liste = listeActive();
  if (!a || !liste) return;
  articleRayon = a;
  const actuel = rayonDe(a, liste);
  $('titre-rayon').textContent = `Rayon de « ${a.nom} »`;
  $('choix-rayons').innerHTML = RAYONS.map((r) => `<button type="button" class="btn-large btn-choix-rayon" data-choix="${r.id}"
    aria-current="${r.id === actuel}"><span aria-hidden="true">${r.icone}</span> ${echapper(r.nom)}</button>`).join('');
  $('dlg-rayon').showModal();
}
$('btn-annuler-rayon').addEventListener('click', () => $('dlg-rayon').close());
$('choix-rayons').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-choix]');
  const liste = listeActive();
  if (!btn || !articleRayon || !liste) return;
  $('dlg-rayon').close();
  store.changerRayon(articleRayon.id, btn.dataset.choix);
  const cle = normaliser(articleRayon.nom);
  if (proprio() && cle) store.apprendreRayon(liste.id, cle, btn.dataset.choix);
  articleRayon = null;
});

$('btn-vider').addEventListener('click', () => {
  const ids = articlesDe(etat.active).filter((a) => a.coche).map((a) => a.id);
  if (ids.length) store.supprimerArticles(ids);
});

$('form-ajout').addEventListener('submit', (e) => {
  e.preventDefault();
  const liste = listeActive();
  const nom = $('champ-nom').value.trim();
  const quantite = $('champ-qte').value.trim();
  if (!liste) return;
  if (!nom) { $('champ-nom').focus(); return; }
  // On évite le doublon : si l'article est déjà dans la liste, on le remet « à prendre ».
  const existant = articlesDe(liste.id).find((a) => a.nom.toLowerCase() === nom.toLowerCase());
  if (existant) {
    if (existant.coche) store.basculer(existant.id, false);
  } else {
    store.ajouterArticle(liste.id, nom, quantite, liste.partage || []);
  }
  $('champ-nom').value = '';
  $('champ-qte').value = '';
  $('champ-nom').focus();
});

/* ----- Créer / renommer une liste ----- */
let modeDialogueListe = 'creer';
function ouvrirDialogueListe(mode) {
  modeDialogueListe = mode;
  const renommer = mode === 'renommer';
  $('titre-dlg-liste').textContent = renommer ? 'Renommer la liste' : 'Nouvelle liste';
  $('btn-ok-liste').textContent = renommer ? 'Renommer' : 'Créer la liste';
  $('champ-liste').value = renommer ? (listeActive()?.nom || '') : '';
  $('dlg-liste').showModal();
  $('champ-liste').select();
}

$('btn-annuler-liste').addEventListener('click', () => $('dlg-liste').close());

// Chaque bouton agit directement au clic (on ne dépend pas de l'événement « close »,
// envoyé en différé, voire pas du tout, par certains navigateurs).
$('form-liste').addEventListener('submit', (e) => {
  e.preventDefault();
  const nom = $('champ-liste').value.trim();
  if (!nom) { $('champ-liste').focus(); return; }
  $('dlg-liste').close();

  if (modeDialogueListe === 'renommer') {
    const liste = listeActive();
    if (liste && liste.nom !== nom) store.renommerListe(liste.id, nom);
    return;
  }
  const deja = etat.listes.find((l) => l.nom.toLowerCase() === nom.toLowerCase());
  if (deja) { etat.active = deja.id; rendre(); return; }
  const utilisees = new Set(etat.listes.map((l) => l.couleur));
  const couleur = COULEURS_SUPP.find((c) => !utilisees.has(c)) || COULEURS_SUPP[etat.listes.length % COULEURS_SUPP.length];
  const ordre = Math.max(0, ...etat.listes.map((l) => l.ordre || 0)) + 1;
  etat.active = store.ajouterListe(nom, couleur, ordre);
  localStorage.setItem('courses-liste-active', etat.active);
  rendre();
});

/* ----- Partage ----- */
let partageEnCours = [];
function rendrePartage() {
  $('liste-partage').innerHTML = partageEnCours.map((email) => `<li>
    <span class="email">${echapper(email)}</span>
    <button type="button" class="btn-texte" data-retirer="${echapper(email)}">Retirer</button>
  </li>`).join('');
  $('aucun-partage').hidden = partageEnCours.length > 0;
}
function enregistrerPartage() {
  const liste = listeActive();
  if (!liste) return;
  store.partagerListe(liste.id, [...partageEnCours], articlesDe(liste.id).map((a) => a.id));
  rendrePartage();
}

$('btn-ajout-email').addEventListener('click', () => {
  const email = $('champ-email').value.trim().toLowerCase();
  $('erreur-partage').textContent = '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    $('erreur-partage').textContent = 'Adresse invalide. Exemple : prenom.nom@gmail.com';
    return;
  }
  if (!partageEnCours.includes(email)) {
    partageEnCours.push(email);
    enregistrerPartage();
  }
  $('champ-email').value = '';
});
$('champ-email').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { e.preventDefault(); $('btn-ajout-email').click(); }
});
$('liste-partage').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-retirer]');
  if (!btn) return;
  partageEnCours = partageEnCours.filter((x) => x !== btn.dataset.retirer);
  enregistrerPartage();
});

/* ----- Options ----- */
$('btn-options').addEventListener('click', () => {
  const liste = listeActive();
  const avecListe = proprio() && !!liste;
  $('btn-partager').hidden = !avecListe;
  $('btn-renommer').hidden = !avecListe;
  $('btn-suppr-liste').hidden = !avecListe || etat.listes.length <= 1;
  if (liste) {
    $('btn-partager').textContent = `Partager « ${liste.nom} »`;
    $('btn-suppr-liste').textContent = `Supprimer la liste « ${liste.nom} »`;
  }
  $('btn-deconnexion').hidden = modeDemo;
  $('dlg-options').showModal();
});

$('form-partage').addEventListener('submit', (e) => e.preventDefault());
$('btn-fin-partage').addEventListener('click', () => $('dlg-partage').close());

$('dlg-options').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const choix = btn.dataset.action;
  const liste = listeActive();
  $('dlg-options').close();
  if (choix === 'deconnexion') store.deconnexion();
  if (choix === 'renommer' && liste) ouvrirDialogueListe('renommer');
  if (choix === 'partager' && liste) {
    partageEnCours = [...(liste.partage || [])];
    $('titre-partage').textContent = `Partager « ${liste.nom} »`;
    $('champ-email').value = '';
    $('erreur-partage').textContent = '';
    rendrePartage();
    $('dlg-partage').showModal();
  }
  if (choix === 'supprimer-liste' && liste) {
    const ids = articlesDe(liste.id).map((a) => a.id);
    const msg = ids.length
      ? `Supprimer la liste « ${liste.nom} » et ses ${ids.length} article(s) ?`
      : `Supprimer la liste « ${liste.nom} » ?`;
    if (confirm(msg)) {
      store.supprimerListe(liste.id, ids);
      etat.active = etat.listes.find((l) => l.id !== liste.id)?.id;
      rendre();
    }
  }
});
