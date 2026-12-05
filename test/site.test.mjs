import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

const readPage = (route = '') =>
  readFileSync(new URL(`../dist/${route}index.html`, import.meta.url), 'utf8');

test('посетитель находит Prosto Space на главной и открывает веб-версию', () => {
  const home = readPage();
  assert.match(home, /<html lang="ru"/);
  const content = home.match(/<main\b[^>]*>(.*?)<\/main>/s)?.[1] ?? '';
  assert.match(content, /<h1[^>]*>Продукты<\/h1>/);
  assert.match(content, /<a[^>]*href="\/products\/prosto-space\/"[^>]*>\s*<h2[^>]*>Prosto Space<\/h2>/s);
  assert.equal((home.match(/href="\/blog\/"[^>]*>Блог<\/a>/g) ?? []).length, 1);
  assert.doesNotMatch(home, /Смотреть продукты|\/blog\/site-launch\//);

  const product = readPage('products/prosto-space/');
  assert.match(product, /<h1[^>]*>Prosto Space<\/h1>/);
  assert.match(product, /href="https:\/\/prostodot\.github\.io\/releases\/space-web\/"[^>]*>Открыть веб-версию<\/a>/);
});

test('посетитель может импортировать виджет магазина по ссылке и QR-коду', () => {
  const product = readPage('products/prosto-space/');
  const fragment = product.match(/href="https:\/\/prostodot\.github\.io\/releases\/space-web\/#share=([\w-]+)"[^>]*>Импортировать виджет магазина<\/a>/)?.[1];
  assert.ok(fragment, 'На странице нужна ссылка на конфигурацию виджета магазина.');
  const store = JSON.parse(gunzipSync(Buffer.from(fragment, 'base64url')).toString('utf8'));
  assert.equal(store.widgets[0].title, 'Магазин виджетов');
  assert.equal(store.definitions[0].sources.catalog.endpoint, 'https://prostodot.github.io/space-catalog/widgets.json');
  assert.match(product, /<img[^>]*src="data:image\/png;base64,[^"]+"[^>]*alt="QR-код для импорта виджета магазина"/);
});

test('первая публикация доступна в блоге и со страницы связанного продукта', () => {
  const postLink = /href="\/blog\/site-launch\/"[^>]*>Открылся сайт Prosto\.<\/a>/;
  assert.match(readPage('blog/'), postLink);
  assert.match(readPage('products/prosto-space/'), postLink);

  const post = readPage('blog/site-launch/');
  assert.match(post, /<h1[^>]*>Открылся сайт Prosto\.<\/h1>/);
  assert.match(post, /<time[^>]*datetime="2026-11-26"/);
  const relatedProducts = post.match(/<section[^>]*aria-labelledby="related-products"[^>]*>(.*?)<\/section>/s)?.[1] ?? '';
  assert.match(relatedProducts, /href="\/products\/prosto-space\/"[^>]*>Prosto Space<\/a>/);
});

test('Apple Universal Links открывают только ссылки с конфигурацией виджетов', () => {
  const association = JSON.parse(readFileSync(new URL('../dist/.well-known/apple-app-site-association', import.meta.url), 'utf8'));
  assert.deepEqual(association.applinks.details, [{
    appIDs: ['XA4QP9WB8T.com.prostodot.player', 'XA4QP9WB8T.com.prostodot.player.macos'],
    components: [{ '/': '/releases/space-web/', '#': 'share=?*' }],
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
          { '/': '/releases/space-web/', '#': 'share=?*' },
          { '/': '*', exclude: true },
        ],
      },
    },
  }]);
});
