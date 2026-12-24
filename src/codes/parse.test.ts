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

const address = (raw: string) => {
  const code = p(raw);
  return code.kind === 'link' ? code.address : null;
};
test('lookalike letters are shown as they really are', () => {
  expect(p('https://\u0430\u0440\u0440\u04cf\u0435.com/login').label).toBe(
    'xn--80ak6aa92e.com/login'
  );
  expect(address('https://\u0430\u0440\u0440\u04cf\u0435.com/login')).toBe(
    'https://xn--80ak6aa92e.com/login'
  );
});
test('right-to-left letters cannot move another site to the front', () => {
  const raw = 'https://\u05d0.evil.example/\u05d0/google.com';
  expect(p(raw).label).toBe('xn--4db.evil.example/%D7%90/google.com');
  expect(p(raw)).toMatchObject({ raw, url: raw });
});
test('invisible characters are made visible', () =>
  expect(p('https://evil.example/\u202Emoc.elgoog\u200B').label).toBe(
    'evil.example/%E2%80%AEmoc.elgoog%E2%80%8B'
  ));
test('Romanian letters in a path stay readable', () =>
  expect(p('https://example.com/brut\u0103rie').label).toBe('example.com/brut\u0103rie'));
test('the full address keeps a disguising user name', () =>
  expect(address('https://google.com@evil.example/x')).toBe('https://google.com@evil.example/x'));
test('a broken letter does not crash', () =>
  expect(() => p('https://\uD800.example/\uDFFF')).not.toThrow());
