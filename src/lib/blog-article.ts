import '../server/analytics.mjs';
import {articlePaths, href, inLanguage, postLanguage, posts} from './posts';
import {db} from '../server/cms.mjs';

export async function getBlogArticle(slug: string | undefined, language: string, preview = false, legacyEnglish = false) {
 if (!slug) return null;
 const all = await posts(preview);
 const canonical = href(slug,language);
 const source = all.find(item => item.id === slug);
 const original = (legacyEnglish ? undefined : all.find(item => articlePaths(item,preview)[language] === canonical)) ?? source;
 if (!original) return null;

 // Old unprefixed source URLs used the article's original language.
 const selected = !legacyEnglish && language === 'en' && original === source && postLanguage(original) === 'id'
  ? 'id' : language;
 const post = inLanguage(original, selected, preview);
 if (!post) return null;

 const viewsBySlug = new Map(
  db.prepare('SELECT slug, SUM(views) AS views FROM article_analytics_daily GROUP BY slug')
   .all().map(row => [String(row.slug), Number(row.views)]),
 );
 const related = all.filter(item => item.id !== original.id && !item.data.draft)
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
