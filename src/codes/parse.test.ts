import { parseCode as p } from './parse';

test('link', () =>
  expect(p('https://example.com/meniu')).toMatchObject({
    kind: 'link',
    label: 'example.com/meniu',
    url: 'https://example.com/meniu',
  }));
test('capitals', () =>
  expect(p('HTTPS://EXAMPLE.COM/A')).toMatchObject({ kind: 'link', label: 'example.com/A' }));
test('disguised host', () =>
  expect(p('https://google.com@evil.example/x').label).toBe('evil.example/x'));
test('an @ in the path is not a disguise', () =>
  expect(p('https://example.com/@ana').label).toBe('example.com/@ana'));
test('a backslash ends the host, as it does in browsers', () =>
  expect(p('https://evil.example\\@google.com').label).toBe('evil.example\\@google.com'));
test('bare domain root has no slash', () =>
  expect(p('https://example.com/').label).toBe('example.com'));
test('spaces around a link are not opened', () =>
  expect(p(' https://example.com\n')).toMatchObject({ kind: 'link', url: 'https://example.com' }));
test.each([
  'javascript:alert(1)',
  'intent://x#Intent;end',
  'file:///sdcard/a',
  'example.com',
  'https://',
])('%s is plain text', (s) => expect(p(s)).toMatchObject({ kind: 'text', label: s }));
test('phone', () =>
  expect(p('tel:0245123456')).toMatchObject({
    kind: 'phone',
    label: '0245123456',
    url: 'tel:0245123456',
  }));
test('email', () =>
  expect(p('mailto:a@b.ro?subject=x')).toMatchObject({
    kind: 'email',
    label: 'a@b.ro',
    url: 'mailto:a@b.ro?subject=x',
  }));
test('MATMSG email', () =>
  expect(p('MATMSG:TO:a@b.ro;SUB:x;BODY:y;;')).toMatchObject({
    kind: 'email',
    label: 'a@b.ro',
    url: 'mailto:a@b.ro',
  }));
test('wifi with escapes', () =>
  expect(p('WIFI:T:WPA;S:Casa\\;Mea;P:a\\:b\\\\c;;')).toMatchObject({
    kind: 'wifi',
    label: 'Casa;Mea',
    password: 'a:b\\c',
  }));
test('wifi in another order', () =>
  expect(p('WIFI:S:Net;P:pw;T:WPA;H:true;;')).toMatchObject({ label: 'Net', password: 'pw' }));
test('open wifi', () => expect(p('WIFI:T:nopass;S:Cafe;;')).toMatchObject({ password: null }));
test('wifi without a name is plain text', () =>
  expect(p('WIFI:T:WPA;P:x;;')).toMatchObject({ kind: 'text' }));
test('raw is never changed', () =>
  expect(p('  https://example.com\n').raw).toBe('  https://example.com\n'));
