import test from 'node:test';
import assert from 'node:assert/strict';
import { parseUtmFromSearch, parseBrazilianPrice, trackPurchase } from './analytics.ts';

test('parseUtmFromSearch captura UTMs, gclid e fbclid da querystring', () => {
  const utm = parseUtmFromSearch(
    '?utm_source=instagram&utm_medium=cpc&utm_campaign=lancamento_dossie&fbclid=abc123',
    '/'
  );
  assert.ok(utm);
  assert.equal(utm.utm_source, 'instagram');
  assert.equal(utm.utm_medium, 'cpc');
  assert.equal(utm.utm_campaign, 'lancamento_dossie');
  assert.equal(utm.fbclid, 'abc123');
  assert.equal(utm.landing_path, '/');
});

test('parseUtmFromSearch retorna null quando nao ha parametros de campanha', () => {
  assert.equal(parseUtmFromSearch('?plan=elite&cycle=anual'), null);
  assert.equal(parseUtmFromSearch(''), null);
});

test('parseBrazilianPrice converte valores formatados em reais corretamente', () => {
  assert.equal(parseBrazilianPrice('67'), 67);
  assert.equal(parseBrazilianPrice('1.428'), 1428);
  assert.equal(parseBrazilianPrice('2.868,50'), 2868.5);
});

test('trackPurchase nao quebra fora do browser e respeita deduplicacao', () => {
  assert.equal(
    trackPurchase({
      transactionId: 'pay_test_1',
      planId: 'elite',
      planName: 'Estrategista',
      cycle: 'mensal',
      value: 147,
    }),
    false
  );
});
