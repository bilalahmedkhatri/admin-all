const {test,after}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),Module=require('node:module'),ts=require('typescript');
const React=require('react');
const {renderToStaticMarkup}=require('react-dom/server');
const messages=require('../src/messages/en.json');
const nativeLoad=Module._load;
require.extensions['.tsx']=function(module,file){module._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,file)};
Module._load=function(name,...args){
 if(name==='next-intl')return {useLocale:()=> 'en',useTranslations:namespace=>(key,values={})=>{let text=(namespace+'.'+key).split('.').reduce((value,part)=>value?.[part],messages);assert.equal(typeof text,'string','Missing translation '+namespace+'.'+key);for(const [name,value]of Object.entries(values))text=text.replaceAll('{'+name+'}',value);return text;}};
 if(name==='@/i18n/navigation')return {Link:({children,...props})=>React.createElement('a',props,children)};
 return nativeLoad.call(this,name,...args);
};
after(()=>{Module._load=nativeLoad;});
const Table=require('../src/components/blog/BlogPostsTable.tsx').default;
const Counts=require('../src/components/blog/BlogWebsiteCounts.tsx').default;
const Header=require('../src/components/blog/BlogPageHeader.tsx').default;
const CreatorLinks=require('../src/components/blog/CreatorProfileLinks.tsx').default;
const {publishedBlogUrl}=require('../src/lib/gateway/blog-navigation.ts');
const {nextBlogSort}=require('../src/lib/gateway/blog-sort.ts');
const post={id:9,title:'Saved article',slug:'saved-article',excerpt:'Summary',locale:'en',version:1,status:'published',category_id:null,cover_asset_id:null,author_name:'Original writer',author_designation:null,metadata_json:{canonical_url:'https://example.test/blog/saved-article'},created_at:'2026-10-25T11:30:00Z',updated_at:'2026-10-27T16:45:00Z',published_at:'2026-10-26T00:00:00Z'};
const groups=['azeemlab','ailettergen'].map(key=>({app:{key,label:key==='azeemlab'?'AzeemLab':'AILetterGen',configured:true},items:[post],total:1,page:1,page_size:20,error:''}));
test('saved blogs table distinguishes website-scoped IDs and shows stored publication dates and creator for administrators',()=>{
 const html=renderToStaticMarkup(React.createElement(Table,{groups,isAdmin:true,canUpdate:true}));
 assert.match(html,/<table/);assert.match(html,/Created by/);assert.match(html,/Original writer/);
 assert.match(html,/AzeemLab/);assert.match(html,/AILetterGen/);
 assert.match(html,/href="\/blog-editor\/edit\/azeemlab\/9"/);
 assert.match(html,/href="\/blog-editor\/edit\/ailettergen\/9"/);
 assert.match(html,/datetime="2026-10-26T00:00:00Z"/i);
 assert.match(html,/View published post/);
});
test('ordinary members see created and updated dates while unpublished drafts have no publication link or invented publication date',()=>{
 const draft={...post,status:'draft',published_at:null};
 const html=renderToStaticMarkup(React.createElement(Table,{groups:[{...groups[0],items:[draft]}],isAdmin:false,canUpdate:false}));
 assert.doesNotMatch(html,/Created by|Original writer|View published post/);
 assert.equal((html.match(/<time /g)||[]).length,2);
 assert.doesNotMatch(html,/datetime="2026-10-26T00:00:00Z"/i);
 assert.match(html,/Open post/);
 assert.equal(publishedBlogUrl({...post,metadata_json:{canonical_url:'javascript:alert(1)'}}),null);
 assert.equal(publishedBlogUrl({...post,metadata_json:{canonical_url:'https://user:password@example.test'}}),null);
});

test('creation, latest update and first publication are separate UTC timestamps, including former published drafts',()=>{
 const html=renderToStaticMarkup(React.createElement(Table,{groups:[{...groups[0],items:[{...post,status:'draft'}]}],isAdmin:true,canUpdate:true}));
 assert.match(html,/Created date/);assert.match(html,/Updated date/);assert.match(html,/Published date/);
 for(const field of ['created_at','updated_at','published_at'])assert.ok(html.includes('dateTime="'+post[field]+'"'));
 const formatter=new Intl.DateTimeFormat('en',{dateStyle:'medium',timeStyle:'short',timeZone:'UTC'});
 assert.ok(html.includes(formatter.format(new Date(post.updated_at))));
 assert.match(html,/<time [^>]*><span[^>]*>[^<]+<\/span><span[^>]*>[^<]+<\/span><\/time>/);
 assert.match(html,/All dates are in UTC/);assert.equal((html.match(/<time /g)||[]).length,3);
 assert.doesNotMatch(html,/View published post/);
});

test('missing or malformed dates stay empty and empty table spans match admin and member columns',()=>{
 const html=renderToStaticMarkup(React.createElement(Table,{groups:[{...groups[0],items:[{...post,created_at:undefined,updated_at:'invalid',published_at:null}]}],isAdmin:false,canUpdate:false}));
 assert.doesNotMatch(html,/<time|Invalid Date/);
 for(const [isAdmin,columns] of [[true,8],[false,7]]){
  const empty=renderToStaticMarkup(React.createElement(Table,{groups:[],isAdmin,canUpdate:false}));
  assert.match(empty,new RegExp('colSpan="'+columns+'"','i'));
 }
});

test('date headers expose server sort selection and latest-first then oldest-first behavior',()=>{
 const sort={field:'updated_at',direction:'desc'};
 const html=renderToStaticMarkup(React.createElement(Table,{groups,isAdmin:true,canUpdate:true,sort,onSortChange(){}}));
 assert.match(html,/aria-sort="descending"/);assert.match(html,/Sort by Updated date: oldest first/);
 assert.match(html,/Sort by Created date: newest first/);assert.match(html,/Sort by Published date: newest first/);
 assert.deepEqual(nextBlogSort(sort,'created_at'),{field:'created_at',direction:'desc'});
 assert.deepEqual(nextBlogSort(sort,'updated_at'),{field:'updated_at',direction:'asc'});
 assert.deepEqual(nextBlogSort({field:'created_at',direction:'asc'},'created_at'),{field:'created_at',direction:'desc'});
});
test('website summary displays own count in green and unfiltered website total independently of table pagination',()=>{
 const html=renderToStaticMarkup(React.createElement(Counts,{groups:[{...groups[0],total:1,counts:{mine:2,total:10}}]}));
 assert.match(html,/Your posts: 2; website total: 10/);
 assert.match(html,/text-success-600[^>]*>2<\/span>/);
 assert.match(html,/text-black[^>]*>10<\/span>/);
});

test('editor website badge links to its scoped blog list while plain contexts stay text',()=>{
 const html=renderToStaticMarkup(React.createElement(Header,{title:'Edit post',context:'AzeemLab',contextHref:'/blog-editor-v1.1/posts?app=azeemlab'}));
 assert.match(html,/<a href="\/blog-editor-v1\.1\/posts\?app=azeemlab"[^>]*>AzeemLab<\/a>/);
 const plain=renderToStaticMarkup(React.createElement(Header,{title:'Blogs',context:'All websites'}));
 assert.doesNotMatch(plain,/<a/);assert.match(plain,/All websites/);
});

test('creator optional fields render stored website, platform links and verification state',()=>{
 const html=renderToStaticMarkup(React.createElement(CreatorLinks,{value:{website_url:'https://creator.test',socials:{linkedin:'https://linkedin.com/in/creator'},verified:true},onChange(){}}));
 assert.match(html,/Website URL \(optional\)/);assert.match(html,/value="https:\/\/creator.test"/);
 assert.match(html,/value="https:\/\/linkedin.com\/in\/creator"/);assert.match(html,/LinkedIn|Instagram|TikTok/);
 assert.match(html,/type="checkbox"[^>]*checked=""/);assert.match(html,/Only administrators can change profile verification/);
 assert.doesNotMatch(html,/required=""/);
});
