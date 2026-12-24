import { router } from 'expo-router';

import { getDraft, openCode, openText } from './drafts';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
const opened = () =>
  jest.mocked(router.push).mock.lastCall![0] as { pathname: string; params: any };

test('text reaches the next screen untouched, percent codes included', () => {
  const text = 'https://x.ro/a%20b?c=%2F ș\n100%';
  openCode({ text, kind: 'qr' });
  expect(opened().pathname).toBe('/code');
  expect(getDraft(opened().params.draft)).toEqual({ text, kind: 'qr' });
});
test('a photo travels with its text', () => {
  const photo = { uri: 'file:///data/%2540x/a.jpg', width: 3, height: 4 };
  openText({ text: '', kind: 'qr', photo });
  expect(opened().pathname).toBe('/text');
  expect(getDraft(opened().params.draft)?.photo).toEqual(photo);
});
test('an unknown draft is missing', () => expect(getDraft('nope')).toBeNull());
