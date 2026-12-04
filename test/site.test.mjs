import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const readPage = (route = '') =>
  readFileSync(new URL(`../dist/${route}index.html`, import.meta.url), 'utf8');

test('посетитель находит Prosto Apps на главной и открывает веб-версию', () => {
  const home = readPage();
  assert.match(home, /<html lang="ru"/);
  assert.match(home, /href="\/products\/prosto-apps\/"[^>]*>.*?<h3[^>]*>Prosto Apps<\/h3>/s);

  const product = readPage('products/prosto-apps/');
  assert.match(product, /<h1[^>]*>Prosto Apps<\/h1>/);
  assert.match(product, /href="https:\/\/prostodot\.github\.io\/releases\/apps-web\/"[^>]*>Открыть веб-версию<\/a>/);
});

test('первая публикация доступна в блоге и со страницы связанного продукта', () => {
  const postLink = /href="\/blog\/site-launch\/"[^>]*>Открылся сайт Prosto\.<\/a>/;
  assert.match(readPage('blog/'), postLink);
  assert.match(readPage('products/prosto-apps/'), postLink);

  const post = readPage('blog/site-launch/');
  assert.match(post, /<h1[^>]*>Открылся сайт Prosto\.<\/h1>/);
  assert.match(post, /<time[^>]*datetime="2026-11-26"/);
  const relatedProducts = post.match(/<section[^>]*aria-labelledby="related-products"[^>]*>(.*?)<\/section>/s)?.[1] ?? '';
  assert.match(relatedProducts, /href="\/products\/prosto-apps\/"[^>]*>Prosto Apps<\/a>/);
});

test('Apple Universal Links открывают только ссылки с конфигурацией виджетов', () => {
  const association = JSON.parse(readFileSync(new URL('../dist/.well-known/apple-app-site-association', import.meta.url), 'utf8'));
  assert.deepEqual(association.applinks.details, [{
    appIDs: ['XA4QP9WB8T.com.prostodot.player', 'XA4QP9WB8T.com.prostodot.player.macos'],
    components: [{ '/': '/releases/apps-web/', '#': 'share=?*' }],
  }]);
});

test('Android App Links привязаны к сертификату релизного APK', () => {
  const statements = JSON.parse(readFileSync(new URL('../dist/.well-known/assetlinks.json', import.meta.url), 'utf8'));
  const relation = 'delegate_permission/common.handle_all_urls';
  assert.deepEqual(statements, [{
    relation: [relation],
    target: {
      namespace: 'android_app',
      package_name: 'com.prostodot.player',
      sha256_cert_fingerprints: ['E6:84:B1:A8:44:E0:72:91:DD:D6:E7:13:FD:12:FA:2D:10:E3:F3:24:A8:8B:5E:8B:99:2B:74:DD:7B:26:01:51'],
    },
    relation_extensions: {
      [relation]: {
        dynamic_app_link_components: [
          { '/': '/releases/apps-web/', '#': 'share=?*' },
          { '/': '*', exclude: true },
        ],
      },
    },
  }]);
});
