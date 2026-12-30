import English from '../src/en.mjs';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
export {English};
export const languages='en fr ar tr es de it pt nl pl ru uk hi bn id vi ja ko zh ur'.split(' ');
const slots=t=>(t.match(/\{\w+\}/g) || []).sort();
function compare(source,result,path){
 if(typeof source==='string'){
  assert.equal(typeof result,'string',path);
  assert(result.length||!source.length,path);
  assert(!/[⟦⟧\uFFFD]/.test(result),path);
  assert.deepEqual(slots(source),slots(result),path);
  assert.equal(source.split('\n').length,result.split('\n').length,path);
  return;
 }
 assert.equal(Array.isArray(result),Array.isArray(source),path);
 assert.deepEqual(Object.keys(source).sort(),Object.keys(result).sort(),path);
 for(const key of Object.keys(source))compare(source[key],result[key],path+'.'+key);
}
export async function loadPack(lang){
 assert(languages.includes(lang));
 if(lang==='en')return {lang,words:English,forms:{}};
 const pack=JSON.parse(await readFile(new URL('../locales/'+lang+'.json',import.meta.url)));
 assert.equal(pack.lang,lang);
 compare(English,pack.words,lang);
 const categories=new Intl.PluralRules(lang).resolvedOptions().pluralCategories;
 for(const [key,forms] of Object.entries(pack.forms)){
   assert.equal(key,'matched');
   for(const [category,text] of Object.entries(forms)){
     assert(categories.includes(category),lang+'.'+category);
     compare(English[key],text,lang+'.'+key+'.'+category);
   }
 }
 return pack;
}
