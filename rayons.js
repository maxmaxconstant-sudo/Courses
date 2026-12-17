// Rayons du magasin et dictionnaire pour classer les articles, sans réseau ni IA.
// L'ordre des rayons suit un parcours de supermarché classique (surgelés à la fin).
// Pour ajouter un mot : l'écrire en minuscules, sans accent, au singulier.

export const RAYONS = [
  { id: 'fruits-legumes', nom: 'Fruits et légumes', icone: '🥕' },
  { id: 'boulangerie', nom: 'Boulangerie', icone: '🥖' },
  { id: 'boucherie', nom: 'Boucherie, volaille, poisson', icone: '🥩' },
  { id: 'cremerie', nom: 'Crèmerie, œufs, fromages', icone: '🧀' },
  { id: 'frais', nom: 'Frais : traiteur, charcuterie, pâtes fraîches', icone: '🥓' },
  { id: 'epicerie-salee', nom: 'Épicerie salée', icone: '🍝' },
  { id: 'epicerie-sucree', nom: 'Épicerie sucrée, petit-déjeuner', icone: '🍫' },
  { id: 'boissons', nom: 'Boissons', icone: '🧃' },
  { id: 'hygiene', nom: 'Hygiène et soins', icone: '🧴' },
  { id: 'entretien', nom: 'Entretien', icone: '🧽' },
  { id: 'maison', nom: 'Maison et bazar', icone: '🏠' },
  { id: 'animaux', nom: 'Animaux', icone: '🐾' },
  { id: 'surgeles', nom: 'Surgelés', icone: '❄️' },
  { id: 'autres', nom: 'Autres', icone: '📦' },
];
export const rayonParId = Object.fromEntries(RAYONS.map((r) => [r.id, r]));

const MOTS = {
  'fruits-legumes': `pomme, poire, banane, orange, clementine, mandarine, citron, citron vert, pamplemousse, kiwi, kaki,
    raisin, fraise, framboise, myrtille, cerise, abricot, peche, nectarine, prune, mirabelle, melon, pasteque, ananas,
    mangue, avocat, grenade, figue, litchi, fruit, fruit de saison, tomate, tomate cerise, tomates cerises, concombre,
    courgette, aubergine, poivron, piment, carotte, poireau, oignon, oignon rouge, echalote, ail, gousse d ail, celeri,
    celeri branche, branche de celeri, branches celeri, fenouil, radis, navet, betterave, panais, patate douce,
    pomme de terre, patate, chou, chou fleur, brocoli, chou de bruxelles, epinard, salade, laitue, mache, roquette,
    endive, haricot vert, petit pois frais, champignon, champignon de paris, mais en epi, asperge, artichaut, potiron,
    potimarron, courge, butternut, persil, coriandre, basilic, ciboulette, menthe, aneth, thym frais, gingembre,
    legume, legumes, crudite, pousse d epinard, germe de soja`,
  boulangerie: `pain, baguette, pain de mie, pain complet, brioche, croissant, pain au chocolat, chocolatine,
    viennoiserie, pain burger, pain hamburger, pain hot dog, pain pita, tortilla, wrap, galette de ble, biscotte,
    pain de campagne, ficelle, fougasse, pain d epices`,
  boucherie: `viande, boeuf, steak, steak hache, hache, entrecote, bavette, roti, roti de porc, roti de boeuf, veau,
    porc, cote de porc, filet mignon, echine, agneau, gigot, mouton, poulet, filet de poulet, blanc de poulet,
    cuisse de poulet, aiguillette, dinde, escalope, canard, magret, lapin, saucisse, merguez, chipolata, boudin,
    boudin noir, boudin blanc, chair a saucisse, poisson, saumon, cabillaud, colin, thon frais, truite, crevette,
    moule, gambas, fruits de mer, pave de saumon, filet de poisson, brochette, cordon bleu, nugget, osso bucco,
    pot au feu, bourguignon, paleron, joue de boeuf, tartare`,
  cremerie: `lait, lait demi ecreme, lait entier, beurre, creme, creme fraiche, creme liquide, creme epaisse, oeuf,
    oeufs, yaourt, yogourt, skyr, fromage blanc, petit suisse, faisselle, dessert lacte, creme dessert, danette,
    fromage, emmental, gruyere, comte, beaufort, raclette, reblochon, camembert, brie, coulommiers, chevre, buche de chevre,
    roquefort, bleu, feta, mozza, mozzarella, burrata, parmesan, grana, ricotta, mascarpone, cancoillotte,
    leerdammer, lerdammer, maasdam, cheddar, gouda, edam, mimolette, tomme, saint nectaire, munster, fromage rape,
    rape, kiri, babybel, vache qui rit, boursin, philadelphia, margarine`,
  frais: `pate feuilletee, pate brisee, pate sablee, pate a pizza, pate fraiche, pates fraiches, gnocchi, ravioli,
    raviole, tortellini, lasagne fraiche, jambon, jambon blanc, jambon cru, lardon, lardons, bacon, chorizo, saucisson,
    salami, rosette, pate de campagne, rillette, rillettes, terrine, foie gras, surimi, saumon fume, truite fumee,
    taboule, salade composee, houmous, tzatziki, guacamole, tarama, quiche, pizza, croque monsieur, sandwich,
    plat prepare, traiteur, knacki, saucisse de strasbourg, blanc de dinde, allumette, des de jambon, tofu, nem, samoussa`,
  'epicerie-salee': `pate, pates, spaghetti, tagliatelle, penne, coquillette, fusilli, macaroni, lasagne, riz, riz basmati,
    semoule, couscous, quinoa, boulgour, lentille, pois chiche, haricot rouge, haricot blanc, flageolet, farine,
    fecule, maizena, chapelure, huile, huile d olive, vinaigre, vinaigre balsamique, sel, poivre, epice, curry,
    paprika, cumin, herbes de provence, thym, laurier, origan, cannelle en poudre, bouillon, cube, bouillon de poulet,
    sauce, sauce tomate, coulis de tomate, concentre de tomate, tomate pelee, tomates pelees, passata, pesto,
    ketchup, mayonnaise, moutarde, sauce soja, tabasco, harissa, conserve, boite, thon, sardine, maquereau,
    mais, petit pois, haricot vert en boite, olive, cornichon, capre, soupe, veloute, chips, biscuit aperitif,
    cacahuete, pistache, noix de cajou, amande, noix, noisette, graine, lait de coco, nouille, ramen, puree en flocon,
    vermicelle, sauce bolognaise, sauce pesto, levure, levure chimique, bicarbonate, fond de veau, gnocchi sec`,
  'epicerie-sucree': `sucre, sucre en poudre, cassonade, sucre glace, miel, confiture, pate a tartiner, nutella,
    chocolat, chocolat noir, chocolat au lait, cacao, chocolat en poudre, cereale, cereales, muesli, flocon d avoine,
    granola, biscuit, gateau, madeleine, cookie, petit beurre, gaufre, crepe, compote, fruit au sirop, bonbon,
    chewing gum, barre chocolatee, barre de cereale, cafe, cafe moulu, cafe en grain, capsule, dosette, the, tisane,
    infusion, chicoree, sirop, lait concentre, vanille, sucre vanille, levure boulangere, pepite de chocolat,
    noix de coco rapee, fruit sec, raisin sec, pruneau, datte, abricot sec, creme de marron, speculoos`,
  boissons: `eau, eau gazeuse, eau petillante, pack eau, pack d eau, bouteille d eau, jus, jus d orange, jus de pomme,
    soda, coca, cola, coca cola, ice tea, limonade, orangina, schweppes, perrier, badoit, san pellegrino, biere,
    vin, vin rouge, vin blanc, rose, champagne, cidre, whisky, rhum, vodka, pastis, aperitif, sirop de grenadine,
    boisson, energy drink, red bull, monster, smoothie, lait d amande, lait d avoine, boisson vegetale`,
  hygiene: `shampoing, shampooing, apres shampoing, gel douche, savon, savon liquide, dentifrice, brosse a dent,
    brosse a dents, fil dentaire, bain de bouche, deodorant, deo, rasoir, lame de rasoir, mousse a raser, gel a raser,
    creme hydratante, creme solaire, lait corporel, demaquillant, coton, cotons, coton demaquillant,
    cotons demaquillants, disque demaquillant, coton tige, coton tiges, lingette demaquillante, serviette hygienique,
    tampon, protege slip, cup, mouchoir, mouchoirs, papier toilette, papier wc, pq, maquillage, mascara, rouge a levre,
    baume a levre, vernis, dissolvant, parfum, eau de toilette, laque, gel coiffant, cire, peigne, brosse a cheveux,
    pansement, doliprane, paracetamol, serum physiologique, creme mains, masque visage, gommage, lime a ongle`,
  entretien: `lessive, adoucissant, liquide vaisselle, produit vaisselle, pastille lave vaisselle, tablette lave vaisselle,
    sel lave vaisselle, liquide de rincage, eponge, eponges, serpillere, serpilliere, balai, balai brosse, seau,
    raclette de douche, javel, eau de javel, nettoyant, nettoyant multi surface, produit menager, vinaigre blanc,
    bicarbonate de soude, desinfectant, anticalcaire, gel wc, bloc wc, destop, deboucheur, lingette, lingettes,
    sopalin, essuie tout, sac poubelle, sacs poubelle, gant menage, gants menage, chiffon, microfibre, detachant,
    pierre d argent, cire meuble, desodorisant, febreze, anti moustique, insecticide`,
  maison: `tapis, tapis de sol, tapis sol, boudin de porte, ampoule, pile, piles, bougie, allumette, briquet, aluminium,
    papier aluminium, papier sulfurise, film alimentaire, sac congelation, boite hermetique, tupperware, verre,
    assiette, couvert, torchon, serviette, nappe, serviette en papier, gobelet, paille, cintre, rallonge, multiprise,
    scotch, ruban adhesif, colle, ciseaux, stylo, cahier, enveloppe, timbre, cadeau, papier cadeau, carte,
    plante, terreau, pot, vase, cadre, coussin, plaid, drap, housse, oreiller, couette, rideau, bouillotte,
    chausson, chaussette, collant, porte manteau, crochet, patere, poele, casserole, ustensile, spatule, louche`,
  animaux: `croquette, croquettes, patee, litiere, friandise pour chien, friandise pour chat, os a macher, nourriture chat,
    nourriture chien`,
  surgeles: `surgele, surgeles, glace, glaces, creme glacee, sorbet, esquimau, cone glace, frite, frites, frite surgelee,
    poisson pane, pizza surgelee, legume surgele, legumes surgeles, epinard surgele, haricot vert surgele,
    steak hache surgele, glacon, glacons, buche glacee, nuggets surgeles`,
};

// minuscules, sans accent, sans ponctuation, sans quantités (« 2 », « 1kg », « 500g », « (1) »)
export function normaliser(texte) {
  return String(texte || '')
    .toLowerCase()
    .replace(/œ/g, 'oe').replace(/æ/g, 'ae')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/['’\-_/.,;:!?+*]/g, ' ')
    .split(/\s+/)
    .filter((m) => m && !/\d/.test(m))
    .join(' ');
}

const echapperRegex = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Tous les mots, les plus longs d'abord : « pâte feuilletée » passe avant « pâte », « eau de javel » avant « eau ».
const REGLES = Object.entries(MOTS)
  .flatMap(([rayon, liste]) => liste.split(',').map((m) => normaliser(m)).filter(Boolean).map((mot) => ({ mot, rayon })))
  .sort((a, b) => b.mot.length - a.mot.length)
  .map(({ mot, rayon }) => ({
    rayon,
    // mot entier, au singulier ou au pluriel ; « de / d' » facultatifs entre les mots
    re: new RegExp('(^| )' + mot.split(' ').map(echapperRegex).map((m) => m + '(?:s|x|es)?').join(' (?:(?:de|d|du|des|a|au|en) )?') + '(?= |$)'),
  }));

// Devine le rayon d'un article à partir de son nom. Renvoie 'autres' si aucun mot ne correspond.
export function deviner(nom) {
  const n = normaliser(nom);
  if (!n) return 'autres';
  const regle = REGLES.find((r) => r.re.test(n));
  return regle ? regle.rayon : 'autres';
}
