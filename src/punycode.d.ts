// The slash makes every tool use the npm package, not Node's own deprecated module.
declare module 'punycode/' {
  const punycode: { toASCII(domain: string): string };
  export default punycode;
}
