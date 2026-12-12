import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import { recipePageHtml } from './src/recipe-links.js';
import { builtInRecipes } from './src/recipes.js';

// POUR-46: writes dist/r/<id>.html for each built-in recipe, the app shell with that recipe's title and Open Graph tags,
// so a shared /r/<id> link previews with the recipe name. The app itself reads the path and opens the recipe.
const recipePages = {
  name: 'overpour-recipe-pages',
  apply: 'build',
  /** @param {{ dir?: string }} options */
  writeBundle(options) {
    const outDir = options.dir ?? 'dist';
    const shellHtml = fs.readFileSync(path.join(outDir, 'index.html'), 'utf8');
    fs.mkdirSync(path.join(outDir, 'r'), { recursive: true });
    for (const recipe of builtInRecipes) fs.writeFileSync(path.join(outDir, 'r', `${recipe.id}.html`), recipePageHtml(shellHtml, recipe));
  },
};

export default defineConfig({ plugins: [recipePages] });
