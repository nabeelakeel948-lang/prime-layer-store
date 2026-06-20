const slugify = require('slugify');

/**
 * Generates a URL-safe slug from a product name, e.g.
 * "Black Oversized Shirt" -> "black-oversized-shirt"
 * Appends a short random suffix if forceUnique is true to avoid collisions.
 */
function generateSlug(name, forceUniqueSuffix = false) {
  let slug = slugify(name, { lower: true, strict: true, trim: true });
  if (forceUniqueSuffix) {
    slug += '-' + Math.random().toString(36).slice(2, 6);
  }
  return slug;
}

module.exports = { generateSlug };
