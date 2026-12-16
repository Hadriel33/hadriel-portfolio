// Annotations des tableaux de bord, à la manière d'un relevé (veille Skirook du 16 déc., la méduse) : une légende
// fine en Departure Mono 11 px, reliée à sa donnée par un trait de 1 px.
// Règle : une annotation ne crée aucun chiffre. Elle reprend un nombre déjà présent dans src/dossiers.ts (valeur,
// note, intro ou chiffre clé du même projet) et dit pourquoi ce point compte. Clé : le titre exact du graphique.
//   at   la donnée visée : x d'un point (courbe), libellé d'une barre ou d'une jauge, 'a' ou 'b' pour une paire
//   t    les lignes de la légende, courtes (elles doivent tenir sur un écran de 390 px)
//   dir  courbe seulement : la légende part au-dessus ('up') ou au-dessous ('down') du point
//   short courbe seulement : la légende courte, pour un écran étroit
//   ref  jauge ou barre de référence (le hasard) : dessinée en trame, sans l'accent
export type Note = { at: string; t: string[]; short?: string[]; dir?: 'up' | 'down'; ref?: boolean }

export const NOTES: Record<string, Note[]> = {
  // Padel Snipe
  'Présence dans Brave Search, en % des requêtes suivies': [
    { at: '2026-05-07', t: ['0 / 12 au premier relevé'], short: ['0 / 12 en mai'], dir: 'up' },
    { at: '2026-08-03', t: ['le panel passe', 'de 12 à 18 requêtes'], short: ['panel élargi', '12 → 18 requêtes'], dir: 'down' },
  ],
  'Clubs actifs de l’atlas, par plateforme': [{ at: 'Playtomic · 26 pays', t: ['7 927 clubs en tout sur les trois'] }],
  'Impressions Google, 28 jours': [{ at: 'b', t: ['×11 en 5 mois'] }],
  'Articles publiés par langue': [{ at: 'Anglais', t: ['81 articles sur 4 langues'] }],
  'Lighthouse sur bureau': [{ at: 'Performance', t: ['54 sur mobile, 4G simulée'] }],
  // Écho
  'Réussite sur le jeu de test séparé, passage par passage': [{ at: 'v12', t: ['v12 : 77 %, régression', 'attrapée avant la mise en ligne'], short: ['v12 : 77 %', 'régression attrapée'], dir: 'down' }],
  'Qualité du score de risque (AUC × 100)': [{ at: 'Hasard', t: ['0,5 = hasard'], ref: true }],
  // Rhinov
  'Tickets de recette par page': [{ at: 'Accueil', t: ['la page la plus reprise'] }],
  'Coach Cadeaux : 32 retours de recette triés': [{ at: 'MVP', t: ['bugs, textes, petits réglages'] }],
  'IA Déco : 12 évolutions classées': [{ at: 'P1', t: ['dont la pop-in de l’offre'] }],
  // Nexta
  'Les 27 sources, par origine': [{ at: 'Shopify : commandes, analytics, CRM', t: ['la caisse, source de vérité'] }],
  'Actions du plan, par phase': [{ at: 'J0 à J30 : stopper les fuites', t: ['couper d’abord ce qui ne rapporte pas'] }],
  'Skills par machine': [{ at: 'Data Analyst', t: ['6 des 12 Skills'] }],
  // Orchestre à l'École
  'Ce que coûte vraiment chaque palier': [{ at: '100 € · un ukulélé', t: ['un don de 100 € coûte 34 €'] }],
  // Village Vivant
  'Coût estimé par mois': [{ at: 'Parler à un villageois (Sonnet)', t: ['estimation sur les tarifs publics'] }],
}
