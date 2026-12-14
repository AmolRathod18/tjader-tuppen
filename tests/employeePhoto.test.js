import test from 'node:test';
import assert from 'node:assert/strict';
import { isSupportedPhoto, MAX_PHOTO_INPUT, photoPath } from '../src/lib/employeePhoto.js';

test('photo object path uses only the existing employee UUID and one fixed filename', () => {
  assert.equal(photoPath('A0000000-0000-4000-8000-000000000001'), 'a0000000-0000-4000-8000-000000000001/avatar.jpg');
  for (const invalid of ['../other', 'x/avatar.jpg', null, 'a0000000-0000-4000-8000-000000000001/another.jpg']) {
    assert.equal(photoPath(invalid), null);
  }
});

test('employee photos accept only bounded JPEG, PNG and WebP inputs', () => {
  for (const type of ['image/jpeg', 'image/png', 'image/webp']) assert.ok(isSupportedPhoto({ type, size: MAX_PHOTO_INPUT }));
  assert.equal(isSupportedPhoto({ type:'image/svg+xml', size: 100 }), false);
  assert.equal(isSupportedPhoto({ type:'image/jpeg', size: MAX_PHOTO_INPUT + 1 }), false);
  assert.equal(isSupportedPhoto({ type:'image/jpeg', size: 0 }), false);
});
