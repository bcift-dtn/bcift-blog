import {posts,href,postLanguage,inLanguage,articlePaths} from './posts';
import {homepageSettings,selectHomepage} from '../server/homepage.mjs';
import {thumbnailFocus} from './image-focus.mjs';
import {categoryText} from './categories.mjs';

export function homepageCard(p:Awaited<ReturnType<typeof posts>>[number]){
 return {slug:p.id,title:p.data.title,description:p.data.description,url:href(p.id,postLanguage(p)),image:p.data.image,imageAlt:p.data.imageAlt||p.data.title,thumbnail:thumbnailFocus(p.data.imageFocus),category:categoryText(p.data),publishedAt:p.data.publishedAt?.toISOString()??null};
}

export async function homepageData(){
 const published=await posts(),settings=homepageSettings();
 // Keep source IDs for saved editorial selections; only published English
 // versions may supply the public homepage cards.
 const english=published.filter(p=>inLanguage(p,'en')!==null);
 const articles=selectHomepage(settings,english).map(p=>{
  const localized=inLanguage(p,'en')!;
  return {...homepageCard(localized),url:articlePaths(p).en};
 });
 return {settings,available:published.map(homepageCard),articles};
}
