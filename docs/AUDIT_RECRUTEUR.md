# Audit recruteur (16 déc. 2026)

Question : un recruteur qui passe 60 secondes sur le site comprend-il qui est Hadriel, ce qu'il sait faire et ce qu'il a prouvé, dans chacun de ces domaines : UX/UI, motion, développement, produit, technique, data, dashboards, IA ?

Parcours relu : accueil, voyage et ses cinq stèles, salle des projets (ligne de chaque carte), les neuf pages projet (rôle, « Ce que j'ai fait », chiffres clés, intros des onglets), outils, IA, CV (fiche), contact, CV imprimable `cv.html`. Captures avant et après : `docs/captures/recruteur-avant-*.png` et `recruteur-apres-*.png`, PDF du CV : `docs/captures/recruteur-cv.pdf`.

## 1. Ce que voit un recruteur en 60 secondes (avant)

1. **0 à 10 s, l'accueil.** Le nom, « Data · UX/UI · Tech · Marketing · IA », un cadre « Poste : Product owner, Rhinov · M2 Data Marketing · Bordeaux », l'accroche. Il sait le poste et l'école. Il ne sait pas encore ce qui est prouvé. Aucun lien vers un CV.
2. **10 à 30 s, le voyage.** Cinq stèles, une ligne sourcée chacune (64 388 conversations, jauge de don, 117 820 lignes de Java, ×11 impressions, 93 %). Bonne idée : chaque domaine a sa preuve. Mais il faut faire défiler ; un recruteur pressé clique sur « Projets » ou « CV » dans le menu et les saute.
3. **30 à 50 s, la salle des projets puis une page.** Neuf cartes, un fait par carte. La page projet est complète (rôle, ce que j'ai fait, chiffres, tableau de bord sourcé).
4. **50 à 60 s, CV ou contact.** La fiche du site est soignée. Le CV imprimable n'était atteignable que par un bouton dans la barre de la fiche.

## 2. Matrice domaine × preuve visible

Légende : **fort** = un fait chiffré et sourcé, visible sans chercher ; **dispersé** = des preuves existent mais éparpillées ou mal étiquetées ; **muet** = démontré par le site lui-même, jamais dit.

| Domaine | Où on le voit | Faits sourcés déjà affichés | État avant | Ce qui manquait |
|---|---|---|---|---|
| UX/UI | Stèle des bottes ; Orchestre à l'École (rôle « UX/UI et prototypes codés », 9 captures) ; Post-it campus (DA, mascotte) ; Padel Snipe Smash (DA) ; Rhinov (cahiers des charges desktop et mobile) ; CV (titre Concepteur Designer UI, Figma) ; outil Figma | jauge à 6 paliers, parcours d'un élève en 5 étapes (`dossiers.ts`, OAE) | fort | aucune maquette Figma montrée ; Rhinov n'a aucune capture |
| Motion | Le site entier (voyageur animé, rideaux de caractères, entrée dans une carte, serpent) ; Smash (jeu de jambes, plongeon, célébrations) ; Village Vivant (modèles 3D, compagnons) | aucun chiffre, et aucune phrase | **muet** | le mot n'apparaissait nulle part ; le pied de page disait seulement « Codé avec three.js » ; rien dans le CV |
| Développement | Snipe (onglet Tech), Smash, Village Vivant, Écho, section IA « Construire », outils | 2 992 commits, ≈ 10 100 cas de test, 41 workers (Snipe) ; 55 000 lignes, 60 i/s, 169 tests (Smash) ; 117 820 lignes de Java (Village Vivant) ; 471 tests (Écho) | fort sur le site, **absent du CV imprimable** | le CV A4 n'avait aucune ligne de compétences de développement (ni TypeScript, ni Next.js, ni three.js) |
| Produit | Rhinov (refonte, recette, grille de KPI, backlog IA Déco, Coach Cadeaux) ; Snipe (fondateur, offres Free / Pro / Elite, relance J+7) ; Écho (« l'agent prépare, le commercial valide ») ; Post-it campus | 127 tickets de recette, 115 validés ; 7 seuils de KPI, chacun avec sa décision ; 12 évolutions classées P1 à P3 ; 32 retours triés (`dossiers.ts`, Rhinov) | **dispersé** | la carte Rhinov parlait data (64 388 conversations), son sous-titre disait « produit, marketing & data », sa phrase « j'y travaille le produit, le CRM et la data » ; le CV A4 résumait Rhinov en mots-clés sans un seul résultat produit |
| Technique (tracking, SEO technique, perf) | Rhinov (plan de marquage, migration du blog) ; Snipe (onglets SEO, GEO, Tech) | plan de marquage GA4 de 25 actions en 3 langues, validé le 23 nov. ; 2 109 anciennes adresses testées ; serveur 4,7 s → 0,4 s ; Lighthouse SEO 100 ; 21 robots d'IA autorisés | fort dans les pages, **absent du CV** | rien de tout cela dans le CV A4 |
| Data | Stèle de la lanterne ; Rhinov (onglet Data) ; Écho (onglet Data) ; Nexta (audit) | AUC 0,84, 59 % contre 18 % (Écho) ; 64 388 conversations, 7,06 %, ×4,8, paid 35 % du trafic et 12 % des achats (Rhinov) ; 27 sources croisées (Nexta) | fort | rien |
| Dashboards | Nexta (cockpit, captures de la page des dashboards) ; les tableaux de bord de chaque page projet (faits main, sourcés) ; Power BI dans le CV | cockpit de 13 pages, lu en 4 minutes le lundi (Nexta) | **dispersé** | le mot « dashboards » n'apparaissait que dans le rôle Nexta ; « Ce que j'ai fait » de Nexta ne citait pas le cockpit ; CV A4 muet ; Nexta absent des projets du CV |
| IA | Section IA (cinq systèmes) ; stèle du serpent ; Écho, Nexta, Village Vivant, Post-it campus, Rhinov (onglet IA) | 93 % (28 sur 30), 0 envoi sans validation (Écho) ; 12 Skills, 3 routines (Nexta) ; 3 $ par jour au plus (Village Vivant) ; 97 % contre 73 % (Post-it) | fort | rien |
| Marketing (bonus, dans le titre) | Stèle de la cape ; Snipe (SEO, GEO, Ads) ; Nexta (plan 90 jours) ; OAE (campagne) | ×11 impressions, 16 / 18 dans Brave, 28 actions sur 90 jours | fort | rien |

Domaines sous-montrés : **motion** (muet), **produit** (fort chez Rhinov mais dispersé et mal étiqueté), **dashboards** (dispersé), **développement et technique sur le CV imprimable** (absents).

Autres constats :
- Le CV imprimable n'avait pas de lien depuis l'accueil ni depuis le contact.
- Sur le CV A4, les projets n'étaient pas cliquables dans le PDF et ne montraient que quatre projets, sans Nexta (dashboards) ni Orchestre à l'École (UX/UI).
- L'accroche contenait « base de données », vocabulaire qu'Hadriel ne veut plus.
- Incohérence de rôle chez Rhinov : « Alternant produit / marketing / CRM » dans `content.ts`, « Product owner en alternance » partout ailleurs.

## 3. Ce qui a été corrigé (faits déjà sourcés uniquement)

- **Accueil** : lien « CV · une page, à imprimer » dans le cadre du poste (bureau et mobile) ; méta description réécrite pour un recruteur (poste, école, domaines, CV) ; titre de l'onglet ; « base de données » retiré de l'accroche (« de la donnée à l'IA ») ; pied de page qui dit que le site est conçu, codé et animé par lui (le motion n'est plus muet).
- **Contact** : quatrième lien « CV, une page A4, à imprimer ou en PDF ».
- **Produit** : la carte Rhinov porte maintenant un fait produit (« Refonte du site : 127 tickets de recette suivis ») ; sous-titre « Alternance · product owner, data et tracking » ; phrase d'en-tête qui dit ce qu'il fait (cahiers des charges, recette jusqu'à la mise en ligne) ; rôle aligné sur « Product owner en alternance ».
- **Dashboards** : Nexta, « Ce que j'ai fait » commence par le cockpit de 13 pages et ses dashboards ; ligne Data du CV : « dashboards et cockpit de pilotage, plans de marquage ».
- **Motion** : ligne UX/UI du CV « motion : animations et monde 3D de ce site en three.js » ; rôle de Smash « … DA, animation, son et monétisation » ; outil three.js « le monde en glyphes de ce site, et ses animations ».
- **CV imprimable** : ligne de domaines sous le nom ; ligne « Développement » (sur le CV A4 seulement, la fiche du site reste sans Tech) ; expérience Rhinov réécrite avec la refonte, la grille de KPI, le plan de marquage, la migration du blog et l'analyse du Compagnon IA ; expérience Padel Snipe avec 2 992 commits, ×11 impressions, ~190 comptes ; six projets avec leur fait le plus fort et leur lien cliquable dans le PDF ; une page A4 vérifiée au rendu PDF.

## 4. L'accroche : trois propositions

Actuelle (mise à jour) : « Du produit au code, de la donnée à l'IA : je fais toute la chaîne, sans sous-traiter. » Les deux relectures la trouvent générique : elle promet sans montrer. Trois versions, chacune bâtie sur un fait vérifiable du site. À Hadriel de choisir ; rien n'est remplacé sur le site.

1. **Le fondateur.** « Padel Snipe, je l'ai conçu, codé et lancé seul : 2 992 commits depuis mars 2026, et ses impressions Google multipliées par 11 en cinq mois. »
   Sources : historique GitHub du 8 déc. 2026 ; Search Console, relevés du 3 juin et du 2 nov. 2026 (`dossiers.ts`, Padel Snipe).
2. **Le product owner qui code.** « Chez Rhinov, j'écris les cahiers des charges et je tiens la recette : 127 tickets sur la refonte du site. À côté, je code mes propres produits, et Padel Snipe est en production. »
   Sources : suivi de recette du 4 juin 2026 (`dossiers.ts`, Rhinov) ; Padel Snipe, « SaaS perso · en production » (`content.ts`).
3. **L'IA qu'on peut vérifier.** « Mon agent Écho réussit 28 cas sur 30 d'un jeu de test gardé à part, et aucune relance ne part sans qu'un commercial la valide. C'est comme ça que je construis avec l'IA. »
   Source : bilan chiffré d'Écho, 3 déc. 2026 (`dossiers.ts`, Écho ; section IA).

Recommandation : la 2. C'est la seule qui dit le poste qu'un recruteur cherche (product owner) et la preuve qu'il code, en une phrase ; la 1 et la 3 sont déjà sur les stèles, les cartes et la section IA.

## 5. Ce qui reste (hors de ce chantier)

- **Lien du portfolio sur le CV A4** : le site n'a pas encore d'adresse publique (l'aperçu est privé). À ajouter dans la ligne de contact de `cv.html` dès qu'elle existe.
- **Ligne « Développement » du CV A4** : ajoutée parce qu'un recruteur la cherche ; la fiche du site reste sans Tech (choix du 15 déc.). À confirmer par Hadriel.
- **Rhinov sans aucune capture** (déjà noté dans `docs/SUITE.md`) : c'est le projet le plus fort côté produit et le seul sans image. Des maquettes Figma publiables montreraient aussi l'UX/UI.
- **Le motion n'a pas de stèle ni de projet à lui.** Le site en est la preuve. Une piste : une ligne sous « Tableau de bord » ou dans la galerie de ce site ; ou un projet « ce site » dans la salle. À décider.
- **La ligne des rôles de l'accueil** (« Data · UX/UI · Tech · Marketing · IA ») ne dit pas « Produit », alors que c'est le poste. Elle suit l'ordre des cinq stèles (`journey.ts`, hors de ce chantier) : pour l'ajouter, il faudrait aussi une stèle ou accepter un écart.
- **« Base » dans le schéma d'architecture de Padel Snipe** (onglet Tech, nœud « Base · Supabase · 219 migrations ») : vocabulaire de base de données visible. C'est un graphique, laissé à l'équipe des tableaux de bord.
- **Audit MaCoque** n'a ni onglet ni capture : sa page est la plus mince.
- **Disponibilité** : ni le site ni le CV ne disent à partir de quand Hadriel cherche, ni quel contrat. Aucune source dans le dépôt ; à demander.
