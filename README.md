# Bento Japonais

Un petit configurateur interactif de bento japonais à 5 compartiments, codé en **HTML, CSS et JavaScript pur** (sans framework, ni dépendance externe).

L'idée était de pouvoir composer son bento en choisissant un ingrédient par catégorie, voir le plateau se remplir en direct avec le prix et les macros (calories, protéines, glucides, lipides), puis retrouver sa sélection dans un panier avec export JSON.

| Desktop | Mobile |
| :---: | :---: |
| ![Aperçu desktop](docs/preview-desktop.png) | <img src="docs/preview-mobile.png" alt="Aperçu mobile" width="250" /> |

## Ce que j'ai appris sur ce projet

- **Séparer la logique métier du DOM** : garder tous les calculs (prix, calories, macros, filtres de recherche) dans `src/lib/nutrition.js` m'a permis de les tester directement avec Node (`node --test`) sans avoir besoin de navigateur.
- **Manipuler le DOM proprement en Vanilla JS** : créer les éléments avec `document.createElement` et `createElementNS` (pour les icônes SVG) via un petit helper `el()`, au lieu d'utiliser `innerHTML`.
- **Structurer le CSS sans framework** : découper les styles par responsabilité (`tokens`, `layout`, `picker`, `preview`, `cart`, `responsive`), utiliser CSS Grid et positionner les 5 compartiments du plateau en pourcentage.
- **Penser à l'accessibilité** : gérer la navigation au clavier dans les onglets (flèches gauche/droite), fermer la modale avec `Échap`, garder le focus à l'intérieur et le restaurer à la fermeture.
- **Alléger les médias** : passer toutes les images en WebP avec des noms alignés sur les `slug` du JSON pour garder un projet léger (~2 Mo).

## Lancer en local

```bash
# Lancer les tests unitaires
npm test

# Ouvrir le site en local (ou avec Live Server dans VS Code)
python -m http.server 3000
```

Puis ouvrir `http://localhost:3000`.
