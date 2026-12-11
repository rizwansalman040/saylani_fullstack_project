export function categoryKey(name) {
  return typeof name === 'string' ? name.trim().toLowerCase() : '';
}

export function getCatalogCategories(categories, products) {
  const byName = new Map();

  for (const { name, imageUrl } of categories) {
    const key = categoryKey(name);
    if (key && !byName.has(key)) byName.set(key, { key, name: name.trim(), imageUrl });
  }

  for (const { category, imageUrl } of products) {
    const key = categoryKey(category);
    if (key && !byName.has(key)) byName.set(key, { key, name: category.trim(), imageUrl });
  }

  return [...byName.values()];
}
