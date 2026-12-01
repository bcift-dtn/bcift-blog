import '../server/analytics.mjs';
import {articlePaths, inLanguage, postLanguage, posts} from './posts';
import {asPost, db} from '../server/cms.mjs';

export async function getBlogArticle(slug: string | undefined, language?: string, preview = false) {
 if (!slug) return null;
 const row = db.prepare('SELECT * FROM articles WHERE slug=?').get(slug);
 const all = await posts();
 const original = row
  ? (row.status === 'published' || preview ? asPost(row) : null)
  : all.find(post => post.id === slug);
 if (!original) return null;

 const selected = language ?? postLanguage(original);
 if (language === postLanguage(original)) return null;
 const post = inLanguage(original, selected, preview);
 if (!post) return null;

 const viewsBySlug = new Map(
  db.prepare('SELECT slug, SUM(views) AS views FROM article_analytics_daily GROUP BY slug')
   .all().map(row => [String(row.slug), Number(row.views)]),
 );
 const related = all.filter(item => item.id !== slug)
  .flatMap(item => inLanguage(item, selected) ?? []);
 const popular = [...related]
  .sort((a, b) => (viewsBySlug.get(b.id) ?? 0) - (viewsBySlug.get(a.id) ?? 0))
  .slice(0, 6);
 const languagePaths = articlePaths(original, preview);
 if (preview) {
  for (const code of Object.keys(languagePaths)) languagePaths[code] += '?preview=1';
 }
 return {post, related: related.slice(0, 3), popular, language: selected, languagePaths, preview};
}
