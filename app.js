// Interface de l'appli Courses.
import { demarrer, modeDemo, COULEURS_SUPP } from './donnees.js';

const $ = (id) => document.getElementById(id);
const echapper = (t) => String(t ?? '').replace(/[&<>"']/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const COCHE_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const etat = {
  listes: [],
  articles: [],
  active: localStorage.getItem('courses-liste-active') || 'alimentaire',
  dernierAjout: null,
  erreur: '',
};
let store;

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
      surDonnees({ listes, articles }) {
        etat.listes = listes.sort((a, b) => (a.ordre ?? 99) - (b.ordre ?? 99));
        etat.articles = articles;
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
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
window.addEventListener('online', rendreBandeau);
window.addEventListener('offline', rendreBandeau);

/* ---------- Rendu ---------- */
function listeActive() {
  return etat.listes.find((l) => l.id === etat.active) || etat.listes[0];
}

function rendre() {
  const liste = listeActive();
  if (!liste) return;
  etat.active = liste.id;
  document.documentElement.style.setProperty('--c', liste.couleur);

  // Onglets
  $('onglets').innerHTML = etat.listes.map((l) => {
    const nb = etat.articles.filter((a) => a.listeId === l.id && !a.coche).length;
    return `<button type="button" class="onglet" data-liste="${echapper(l.id)}" style="--couleur:${echapper(l.couleur)}"
      aria-current="${l.id === liste.id}"><span class="pastille"></span>${echapper(l.nom)}${nb ? `<span class="nb">${nb}</span>` : ''}</button>`;
  }).join('') + `<button type="button" class="onglet onglet-ajout" id="btn-nouvelle-liste" aria-label="Nouvelle liste">+ Liste</button>`;

  // Articles
  const articles = etat.articles.filter((a) => a.listeId === liste.id);
  const aPrendre = articles.filter((a) => !a.coche).sort((a, b) => (a.creeLe || 0) - (b.creeLe || 0));
  const pris = articles.filter((a) => a.coche).sort((a, b) => (b.cocheLe || 0) - (a.cocheLe || 0));

  $('titre-liste').textContent = liste.nom;
  $('resume-liste').textContent = aPrendre.length === 0
    ? (pris.length ? 'Tout est pris.' : 'Liste vide.')
    : `${aPrendre.length} à prendre`;
  $('a-prendre').innerHTML = aPrendre.map(ligne).join('');
  $('vide').hidden = aPrendre.length > 0;
  $('bloc-pris').hidden = pris.length === 0;
  $('titre-pris').textContent = `Pris (${pris.length})`;
  $('pris').innerHTML = pris.map(ligne).join('');

  rendreBandeau();
}

function ligne(a) {
  const qte = a.quantite ? `<span class="qte">${echapper(a.quantite)}</span>` : '';
  const nouveau = a.id === etat.dernierAjout ? ' class="nouveau"' : '';
  return `<li${nouveau}>
    <button type="button" class="article" data-basculer="${echapper(a.id)}" role="checkbox" aria-checked="${!!a.coche}">
      <span class="case">${COCHE_SVG}</span><span class="nom">${echapper(a.nom)}</span>${qte}
    </button>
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
    $('champ-liste').value = '';
    $('dlg-liste').showModal();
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
  if (suppr) store.supprimerArticle(suppr.dataset.supprimer);
});

$('btn-vider').addEventListener('click', () => {
  const ids = etat.articles.filter((a) => a.listeId === etat.active && a.coche).map((a) => a.id);
  if (ids.length) store.supprimerArticles(ids);
});

$('form-ajout').addEventListener('submit', (e) => {
  e.preventDefault();
  const nom = $('champ-nom').value.trim();
  const quantite = $('champ-qte').value.trim();
  if (!nom) { $('champ-nom').focus(); return; }
  // On évite le doublon : si l'article est déjà dans la liste, on le remet « à prendre ».
  const existant = etat.articles.find((a) => a.listeId === etat.active && a.nom.toLowerCase() === nom.toLowerCase());
  if (existant) {
    if (existant.coche) store.basculer(existant.id, false);
    etat.dernierAjout = existant.id;
  } else {
    etat.dernierAjout = null;
    store.ajouterArticle(etat.active, nom, quantite);
  }
  $('champ-nom').value = '';
  $('champ-qte').value = '';
  $('champ-nom').focus();
});

$('btn-annuler-liste').addEventListener('click', () => $('dlg-liste').close('annuler'));

$('dlg-liste').addEventListener('close', () => {
  const nom = $('champ-liste').value.trim();
  if ($('dlg-liste').returnValue !== 'ok' || !nom) return;
  const deja = etat.listes.find((l) => l.nom.toLowerCase() === nom.toLowerCase());
  if (deja) { etat.active = deja.id; rendre(); return; }
  const utilisees = new Set(etat.listes.map((l) => l.couleur));
  const couleur = COULEURS_SUPP.find((c) => !utilisees.has(c)) || COULEURS_SUPP[etat.listes.length % COULEURS_SUPP.length];
  const ordre = Math.max(0, ...etat.listes.map((l) => l.ordre || 0)) + 1;
  etat.active = store.ajouterListe(nom, couleur, ordre);
  localStorage.setItem('courses-liste-active', etat.active);
  rendre();
});

$('btn-options').addEventListener('click', () => {
  const liste = listeActive();
  $('btn-suppr-liste').textContent = `Supprimer la liste « ${liste?.nom ?? ''} »`;
  $('btn-suppr-liste').hidden = etat.listes.length <= 1;
  $('btn-deconnexion').hidden = modeDemo;
  $('dlg-options').showModal();
});

$('dlg-options').addEventListener('close', () => {
  const choix = $('dlg-options').returnValue;
  if (choix === 'deconnexion') store.deconnexion();
  if (choix === 'supprimer-liste') {
    const liste = listeActive();
    const ids = etat.articles.filter((a) => a.listeId === liste.id).map((a) => a.id);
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
