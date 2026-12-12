import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { recipeIdFromPath, recipePageHtml, recipePath } from '../src/recipe-links.js';
import { builtInRecipes } from '../src/recipes.js';

const SHELL_HTML = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('POUR-46: a recipe link path names the recipe; other paths name none', () => {
  const cases = [
    ['/r/v60-30-500', 'v60-30-500'],
    ['/r/v60-30-500/', 'v60-30-500'],
    ['/r/v60-30-500.html', 'v60-30-500'],
    ['/r/caf%C3%A9', 'café'],
    ['/r/%E0%A4%A', '%E0%A4%A'],
    ['/', null],
    ['/recipes/daily', null],
  ];
  for (const [pathname, id] of cases) assert.equal(recipeIdFromPath(pathname), id, pathname);
  for (const recipe of builtInRecipes) assert.equal(recipeIdFromPath(recipePath(recipe.id)), recipe.id);
});

test('POUR-46: each recipe page previews with its own title and no leftover generic tags', () => {
  for (const recipe of builtInRecipes) {
    const page = recipePageHtml(SHELL_HTML, recipe);
    const titles = [...page.matchAll(/<meta property="og:title" content="([^"]*)"/g)].map(match => match[1]);
    assert.equal(titles.length, 1, recipe.id);
    assert.ok(titles[0]?.startsWith(recipe.name.replace(/&/g, '&amp;')), `${recipe.id}: ${titles[0]}`);
    assert.equal(page.match(/<title>/g)?.length, 1);
    assert.equal(page.match(/<meta name="description"/g)?.length, 1);
    assert.ok(page.includes('src="/src/main.js"'), 'the page still boots the app');
  }
});
