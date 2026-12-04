import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeApiBaseUrl, isUnexpectedHtmlResponse } from './apiUrl.ts';

test('normalizeApiBaseUrl usa localhost quando vazio', () => {
  assert.equal(normalizeApiBaseUrl(''), 'http://localhost:3001/api');
  assert.equal(normalizeApiBaseUrl(undefined), 'http://localhost:3001/api');
});

test('normalizeApiBaseUrl adiciona https:// e /api quando faltam no dominio de producao', () => {
  assert.equal(
    normalizeApiBaseUrl('editorial-backend-production.up.railway.app'),
    'https://editorial-backend-production.up.railway.app/api'
  );
  assert.equal(
    normalizeApiBaseUrl('editorial-backend-production.up.railway.app/api/'),
    'https://editorial-backend-production.up.railway.app/api'
  );
  assert.equal(
    normalizeApiBaseUrl('https://editorial-backend-production.up.railway.app'),
    'https://editorial-backend-production.up.railway.app/api'
  );
  assert.equal(
    normalizeApiBaseUrl('https://editorial-backend-production.up.railway.app/api/'),
    'https://editorial-backend-production.up.railway.app/api'
  );
});

test('normalizeApiBaseUrl preserva http:// em localhost e caminho relativo /api', () => {
  assert.equal(normalizeApiBaseUrl('localhost:3001'), 'http://localhost:3001/api');
  assert.equal(normalizeApiBaseUrl('/api'), '/api');
});

test('isUnexpectedHtmlResponse detecta fallback SPA HTML disfarçado de 200 OK', () => {
  assert.equal(isUnexpectedHtmlResponse('<!DOCTYPE html><html lang="pt-BR"><head></head></html>'), true);
  assert.equal(isUnexpectedHtmlResponse('<html><body>app</body></html>'), true);
  assert.equal(isUnexpectedHtmlResponse({ token: 'abc', user: { nome: 'Editor' } }), false);
  assert.equal(isUnexpectedHtmlResponse('{"token":"abc"}'), false);
});
