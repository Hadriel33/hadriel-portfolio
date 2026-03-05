# Hadriel Dié — Portfolio RPG
> Jeu interactif style Pokémon HeartGold/SoulSilver

## 🚀 Lancement local (2 min)

### Prérequis
- [Node.js](https://nodejs.org) version 18+

### Étapes

```bash
# 1. Aller dans le dossier
cd hadriel-portfolio

# 2. Installer les dépendances
npm install

# 3. Lancer en local
npm run dev
```

→ Ouvre automatiquement **http://localhost:3000** dans Chrome

---

## 🌐 Déployer en ligne (lien partageable)

### Option A — Vercel (recommandé, 1 commande)

```bash
# Installer Vercel CLI (une seule fois)
npm install -g vercel

# Déployer (première fois = créer un compte gratuit)
vercel

# Redéployer après modifications
vercel --prod
```

→ Tu obtiens un lien type `https://hadriel-portfolio-xxx.vercel.app`

### Option B — Netlify (drag & drop)

```bash
# Build le projet
npm run build

# Puis glisse le dossier /dist sur app.netlify.com
```

---

## 📁 Structure du projet

```
hadriel-portfolio/
├── public/
│   └── assets/           ← Sprites Pokémon HGSS (PNG)
│       ├── ethan.png     ← Personnage jouable
│       ├── npcs.png      ← Personnages NPC
│       ├── nature.png    ← Tilesets nature
│       ├── urban.png     ← Tilesets urbains
│       └── buildings.png ← Bâtiments
├── src/
│   ├── main.js           ← Point d'entrée Phaser
│   ├── config/
│   │   └── world.js      ← Zones, map, données portfolio
│   └── scenes/
│       ├── LoadScene.js  ← Écran de chargement animé
│       └── WorldScene.js ← Monde principal
├── index.html
├── package.json
└── vite.config.js
```

---

## 🎮 Contrôles

| Touche | Action |
|--------|--------|
| WASD / Flèches | Se déplacer |
| E / Espace | Interagir avec une zone |
| B / Échap | Fermer un menu |

---

## 📝 Modifier le contenu

Tout ton contenu portfolio est dans **`src/config/world.js`** → section `ZONES`.

Chaque zone a :
- `label` — nom affiché
- `title` — titre du modal
- `body` — contenu HTML du modal (supporte les tags)

---

## 🔧 Stack technique

- **Phaser 3** — moteur de jeu
- **Vite** — build tool ultrarapide
- **Vercel** — hébergement gratuit
- **Sprites** — Pokémon HeartGold/SoulSilver (The Spriter's Resource)
