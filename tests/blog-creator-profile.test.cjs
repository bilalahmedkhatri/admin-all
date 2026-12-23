const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), ts = require('typescript');
const source = ts.createSourceFile('BlogAuthorCard.tsx', fs.readFileSync(path.resolve(__dirname, '../src/components/blog/BlogAuthorCard.tsx'), 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const component = source.statements.find(n => ts.isFunctionDeclaration(n) && n.name?.text === 'BlogAuthorCard');
const functions = ['editProfile', 'save'].map(name => component.body.statements.find(n => ts.isFunctionDeclaration(n) && n.name?.text === name).getText(source)).join('\n');
const code = ts.transpileModule(functions, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
const { creatorExtraDraft, creatorOptionalPayload } = require('../src/components/blog/creatorProfileFields.ts');
function setup(overrides = {}) {
  const state = { calls: [], opened: false, changed: [], creators: [], notices: [], errors: [] };
  const env = {
    loadingProfile: false, busy: false, uploading: false, isAdmin: true,
    appKey: 'azeemlab', apiEndpoint: '/blog-editor-v1.1/api', selectedCreatorId: 7, target: 7,
    profile: { name: 'Ashaaaz', designation: 'Advisor', description: 'Account biography', avatar_url: 'https://media.test/account.webp' },
    draft: { name: 'William', designation: 'Founder', description: 'Creator biography', department: 'Editorial', avatar_url: '', avatar_upload_token: '', ...creatorExtraDraft() },
    creatorBeforeEdit: null, creatorExtraDraft, creatorOptionalPayload,
    setCreatorBeforeEdit: value => { env.creatorBeforeEdit = value; },
    creatorEnvelopeSchema: {}, authorProfileSchema: {}, t: key => key,
    setTarget: value => { env.target = value; }, setDraft: value => { env.draft = value; },
    setOpen: value => { state.opened = value; }, setLoadingProfile() {}, setBusy() {},
    setError: value => state.errors.push(value), setNotice: value => state.notices.push(value),
    onCreatorSaved: value => state.creators.push(value), onChange: value => state.changed.push(value),
    blogRequest: async (...args) => { state.calls.push(args); return { creator: { id: 7, name: 'William', role: 'Founder', bio: 'Creator biography', department: 'Editorial', avatar: null }, audit_recorded: true }; },
    ...overrides,
  };
  function bind() { return new Function(...Object.keys(env), code + ';return {editProfile, save};')(...Object.values(env)); }
  return { state, env, bind };
}
const event = { preventDefault() {} };

test('opening selected creator loads full creator biography and never the account profile', async () => {
  const { state, env, bind } = setup();
  await bind().editProfile();
  assert.equal(state.calls[0][0], 'azeemlab');
  assert.equal(state.calls[0][1], 'creators');
  assert.deepEqual(state.calls[0][4], { id: '7' });
  assert.equal(env.draft.name, 'William');
  assert.equal(env.draft.description, 'Creator biography');
  assert.equal(env.draft.avatar_url, '');
  assert.equal(env.target, 7); assert.equal(state.opened, true);
});

test('creator save keeps the modal target even if parent selection changes, preserving omitted avatar', async () => {
  const { state, bind } = setup({ selectedCreatorId: 9 });
  await bind().save(event);
  const [app, resource, , init, query] = state.calls[0];
  assert.equal(app, 'azeemlab'); assert.equal(resource, 'creators');
  assert.equal(init.method, 'PATCH'); assert.deepEqual(query, { id: '7' });
  assert.deepEqual(JSON.parse(init.body), { name: 'William', role: 'Founder', bio: 'Creator biography', department: 'Editorial' });
  assert.equal(state.changed.length, 0); assert.equal(state.creators[0].id, 7);
});

test('admin can create an optional-avatar creator and receives it for automatic selection', async () => {
  const { state, bind } = setup({ target: 'new' });
  await bind().save(event);
  assert.equal(state.calls[0][3].method, 'POST'); assert.deepEqual(state.calls[0][4], {});
  assert.equal(state.creators.length, 1); assert.equal(state.changed.length, 0);
});

test('non-admin creator saves never issue a request', async () => {
  const { state, bind } = setup({ isAdmin: false, target: 'new' });
  await bind().save(event);
  assert.equal(state.calls.length, 0); assert.equal(state.creators.length, 0);
  assert.equal(state.errors.at(-1), 'adminOnly');
});

test('creator read failure never opens a mismatched account modal', async () => {
  const { state, bind } = setup({ blogRequest: async () => { throw new Error('Unavailable'); } });
  await bind().editProfile(); assert.equal(state.opened, false); assert.equal(state.errors.at(-1), 'Unavailable');
});

test('default account edit and save still use only the account profile endpoint', async () => {
  const { state, env, bind } = setup({ selectedCreatorId: null });
  await bind().editProfile(); assert.equal(env.target, 'self'); assert.equal(env.draft.name, 'Ashaaaz');
  await bind().save(event); assert.equal(state.calls[0][1], 'profile'); assert.equal(state.calls[0][3].method, 'PATCH');
  assert.equal(state.changed.length, 1); assert.equal(state.creators.length, 0);
});

test('creator avatar updates include the verified upload receipt', async () => {
  const { state, bind } = setup({ draft: { name: 'William', designation: 'Founder', description: '', department: '', avatar_url: 'https://media.test/new.webp', avatar_upload_token: 'receipt', ...creatorExtraDraft() } });
  await bind().save(event);
  const body = JSON.parse(state.calls[0][3].body);
  assert.equal(body.avatar_url, 'https://media.test/new.webp'); assert.equal(body.avatar_upload_token, 'receipt');
});

test('optional creator links and verification round-trip without resending untouched legacy links',()=>{
 const original={id:7,website_url:'https://creator.test',verified:true,socials:{linkedin:'https://linkedin.com/in/author',emailDesk:'mailto:editor@example.test'}};
 const draft=creatorExtraDraft(original);
 assert.deepEqual(creatorOptionalPayload(draft,original),{});
 draft.website_url='https://new.test';draft.socials.linkedin='';draft.socials.youtube='https://youtube.com/@creator';draft.verified=false;
 assert.deepEqual(creatorOptionalPayload(draft,original),{website_url:'https://new.test',verified:false,socials:{linkedin:null,youtube:'https://youtube.com/@creator'}});
 assert.equal(draft.socials.emailDesk,'mailto:editor@example.test');
});

test('new verified creator sends website and social fields to its own app endpoint',async()=>{
 const {state,bind}=setup({target:'new',draft:{name:'Creator',designation:'Editor',description:'',department:'',avatar_url:'',avatar_upload_token:'',website_url:'https://creator.test',socials:{github:'https://github.com/creator'},verified:true}});
 await bind().save(event);const body=JSON.parse(state.calls[0][3].body);
 assert.equal(body.website_url,'https://creator.test');assert.equal(body.verified,true);assert.deepEqual(body.socials,{github:'https://github.com/creator'});
});
