const { test } = require('node:test');
const assert = require('node:assert/strict');
const { savedBlogSeo, blogSeoPayload } = require('../src/lib/gateway/blog-seo.ts');
const { blogDetailsSchema } = require('../src/lib/gateway/blog-client.ts');
const post = {
  title: 'Article title', excerpt: 'Article excerpt',
  metadata_json: { title: 'Generated title', description: 'Generated description' },
  blog_details_json: { seo: null },
};

test('generated saved metadata populates actual fields without inventing keywords', () => {
  assert.deepEqual(savedBlogSeo(post), {
    seoTitle: 'Generated title', metaDescription: 'Generated description', primaryKeyword: '', secondaryKeywords: '',
  });
  assert.equal(blogSeoPayload(savedBlogSeo(post), post), null);
});

test('custom SEO survives a JSON save response and fresh edit load', () => {
  const fields = { seoTitle: 'Custom title', metaDescription: 'Custom description', primaryKeyword: 'automation', secondaryKeywords: 'founders, workflows' };
  const payload = blogSeoPayload(fields, post);
  const saved = JSON.parse(JSON.stringify({ ...post, blog_details_json: { featured_image: null, content_images: [], seo: payload } }));
  assert.equal(blogDetailsSchema.safeParse(saved.blog_details_json).success, true);
  assert.deepEqual(savedBlogSeo(saved), fields);
  assert.deepEqual(blogSeoPayload(savedBlogSeo(saved), saved), payload);
});

test('valid SEO loads independently of incomplete legacy image details', () => {
  const saved = { ...post, blog_details_json: { featured_image: { asset_id: 4 }, seo: { seo_title: 'Saved SEO', meta_description: 'Saved summary', primary_keyword: 'founders', secondary_keywords: ['automation'] } } };
  assert.equal(blogDetailsSchema.safeParse(saved.blog_details_json).success, false);
  assert.deepEqual(savedBlogSeo(saved), { seoTitle: 'Saved SEO', metaDescription: 'Saved summary', primaryKeyword: 'founders', secondaryKeywords: 'automation' });
});

test('legacy explicit metadata keys remain readable and retain precedence over generated metadata', () => {
  const saved = { ...post, metadata_json: { ...post.metadata_json, seo_title: 'Legacy SEO', meta_description: 'Legacy summary', primary_keyword: 'legacy', secondary_keywords: ['one', 'two'] } };
  assert.deepEqual(savedBlogSeo(saved), { seoTitle: 'Legacy SEO', metaDescription: 'Legacy summary', primaryKeyword: 'legacy', secondaryKeywords: 'one, two' });
  assert.equal(blogSeoPayload(savedBlogSeo(saved), saved).seo_title, 'Legacy SEO');
});

test('unchanged generated fields stay automatic when article title and excerpt change', () => {
  const fields = savedBlogSeo(post);
  assert.equal(blogSeoPayload(fields, post), null);
  const saved = { ...post, title: 'Changed title', excerpt: 'Changed excerpt', metadata_json: { title: 'Changed title', description: 'Changed excerpt' } };
  assert.equal(savedBlogSeo(saved).seoTitle, 'Changed title');
  assert.equal(savedBlogSeo(saved).metaDescription, 'Changed excerpt');
});

test('changing keywords alone does not freeze a generated title as an override', () => {
  const payload = blogSeoPayload({ ...savedBlogSeo(post), primaryKeyword: 'founders', secondaryKeywords: ' first, ,second ' }, post);
  assert.deepEqual(payload, { seo_title: null, meta_description: null, primary_keyword: 'founders', secondary_keywords: ['first', 'second'] });
});

test('clearing saved custom fields sends null and reloads generated values after save', () => {
  const saved = { ...post, blog_details_json: { seo: { seo_title: 'Custom', meta_description: 'Custom', primary_keyword: 'custom', secondary_keywords: ['custom'] } } };
  assert.equal(blogSeoPayload({ seoTitle: '', metaDescription: '', primaryKeyword: '', secondaryKeywords: '' }, saved), null);
  assert.deepEqual(savedBlogSeo(post), { seoTitle: 'Generated title', metaDescription: 'Generated description', primaryKeyword: '', secondaryKeywords: '' });
});

test('empty and malformed legacy records produce safe strings', () => {
  assert.deepEqual(savedBlogSeo(), { seoTitle: '', metaDescription: '', primaryKeyword: '', secondaryKeywords: '' });
  assert.deepEqual(savedBlogSeo({ ...post, metadata_json: { title: 42, description: [], primary_keyword: {}, secondary_keywords: [null] }, blog_details_json: { seo: { seo_title: {}, secondary_keywords: 'invalid' } } }), { seoTitle: 'Article title', metaDescription: 'Article excerpt', primaryKeyword: '', secondaryKeywords: '' });
});
