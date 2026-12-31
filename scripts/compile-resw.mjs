// Compile the WinUI-style .resw string sources deterministically, without a
// runtime XML parser or build-only third-party dependencies. Run --check in CI.
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import assert from 'node:assert/strict';
const root=fileURLToPath(new URL('../src/components/Strings/',import.meta.url));
const check=process.argv.includes('--check');
const decode=value=>value.replace(/&(?:#x[\da-f]+|#\d+|amp|lt|gt|quot|apos);/gi,entity=>{const named={'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&apos;':"'"};return named[entity]??String.fromCodePoint(entity.startsWith('&#x')?parseInt(entity.slice(3,-1),16):parseInt(entity.slice(2,-1),10))});
const locales=fs.readdirSync(root,{withFileTypes:true}).filter(e=>e.isDirectory()&&fs.existsSync(path.join(root,e.name,'Resources.resw'))).map(e=>e.name).sort();
assert(locales.includes('en-US'),'Default en-US resources missing');
const dictionaries=new Map();
for(const locale of locales){
 const source=fs.readFileSync(path.join(root,locale,'Resources.resw'),'utf8').replace(/^\uFEFF/,'').replace(/\r\n/g,'\n');
 assert(!/<!DOCTYPE|<!ENTITY/i.test(source),'DTD/entity definitions forbidden in string resources');
 const data=Object.create(null);const seenNames=new Set();const simpleNames=new Set();const qualifiedNames=new Set();const entries=source.matchAll(/<data\s+([^>]+)>([\s\S]*?)<\/data>/g);
 for(const entry of entries){const name=entry[1].match(/\bname\s*=\s*(["'])(.*?)\1/);assert(name,'Resource name missing');const key=decode(name[2]);const nameId=key.toLowerCase();assert(/^[A-Za-z_][A-Za-z0-9_]*(?:\.[A-Za-z_][A-Za-z0-9_]*)?$/.test(key),`Noncanonical resource identifier ${locale}/${key}`);assert(!seenNames.has(nameId),`Case-insensitive duplicate ${locale}/${key}`);seenNames.add(nameId);const uid=nameId.split(".")[0];if(nameId.includes(".")){assert(!simpleNames.has(uid),`Resource UID collision ${locale}/${key}`);qualifiedNames.add(uid)}else{assert(!qualifiedNames.has(uid),`Resource UID collision ${locale}/${key}`);simpleNames.add(uid)}const value=entry[2].match(/<value(?:\s[^>]*)?>([\s\S]*?)<\/value>|<value\s*\/>/);assert(value,`Missing value ${locale}/${key}`);assert(!/<[^>]*>/.test(value[1]??''),`HTML/XML markup must be escaped ${locale}/${key}`);data[key]=decode(value[1]??'');}
 assert.equal(Object.keys(data).length,(source.match(/<data\s/g)??[]).length,`Malformed resource in ${locale}`);
 dictionaries.set(locale,data);
 const generated='// Generated from Resources.resw by scripts/compile-resw.mjs. Do not edit.\nexport default '+JSON.stringify(data,null,2)+';\n';const output=path.join(root,locale,'Resources.ts');
 if(check)assert.equal(fs.readFileSync(output,'utf8').replace(/\r\n/g,'\n'),generated,`Stale ${locale}/Resources.ts`);else if(!fs.existsSync(output)||fs.readFileSync(output,'utf8').replace(/\r\n/g,'\n')!==generated)fs.writeFileSync(output,generated,'utf8');
}
const baseline=dictionaries.get('en-US');const keys=Object.keys(baseline).sort();
const aliasesText=fs.readFileSync(path.join(root,'LegacyResourceAliases.ts'),'utf8');
const aliases=JSON.parse(aliasesText.split('export default ')[1].split(' as Readonly')[0]);
for(const [old,key] of Object.entries(aliases)){assert(!Object.hasOwn(baseline,old),`Legacy resource duplicated: ${old}`);assert(Object.hasOwn(baseline,key),`Legacy alias target missing: ${key}`)}
const components=path.dirname(root);
const scan=folder=>{for(const entry of fs.readdirSync(folder,{withFileTypes:true})){const filename=path.join(folder,entry.name);if(entry.isDirectory()){if(path.resolve(filename)!==path.resolve(root))scan(filename);continue}if(!/\.(?:ts|vue|js)$/.test(entry.name))continue;const source=fs.readFileSync(filename,'utf8');for(const match of source.matchAll(/(?:\bt|\$t)\s*\(\s*(['"])([A-Za-z][\w.-]+)\1/g)){assert(Object.hasOwn(baseline,match[2]),`Missing/noncanonical built-in resource ${match[2]} in ${filename}`)}for(const old of Object.keys(aliases)){assert(!source.includes("'"+old+"'")&&!source.includes('"'+old+'"'),`Legacy resource reference ${old} in ${filename}`)}}};
scan(components);
for(const [locale,data] of dictionaries){assert.deepEqual(Object.keys(data).sort(),keys,`Resource key parity ${locale}`);for(const key of keys){const placeholders=v=>(v.match(/\{\w+\}/g)??[]).sort();assert.deepEqual(placeholders(data[key]),placeholders(baseline[key]),`Placeholder parity ${locale}/${key}`)}}
const registry='// Generated from the Strings locale directories. Do not edit.\n'+locales.map((locale,i)=>`import locale${i} from './${locale}/Resources'`).join('\n')+'\nexport default {\n'+locales.map((locale,i)=>`  ${JSON.stringify(locale)}: locale${i},`).join('\n')+'\n} as Record<string,Record<string,string>>;\n';const target=path.join(root,'index.ts');if(check)assert.equal(fs.readFileSync(target,'utf8').replace(/\r\n/g,'\n'),registry,'Stale locale registry');else if(!fs.existsSync(target)||fs.readFileSync(target,'utf8').replace(/\r\n/g,'\n')!==registry)fs.writeFileSync(target,registry,'utf8');
console.log(`${check?'Verified':'Compiled'} ${locales.length} .resw dictionaries / ${keys.length} keys per locale with exact placeholder parity`);
