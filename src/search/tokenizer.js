const STOP_WORDS = new Set(
  `a an and are as at be been but by can could did do does for from has have how i if in into is it its
     me my no not of on or our should so than that the their them then there these they this to us was
     we were what when where which who why will with would you your about any all also please tell`
    .split(/\s+/)
    .filter(Boolean),
);

/**
 * Lower-cases, splits on non-alphanumeric characters, drops stop words and applies
 * a light suffix stemming so that e.g. "deployments" matches "deployment".
 */
export function tokenize(text) {
  return (text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [])
    .filter((token) => token.length > 1 && !STOP_WORDS.has(token))
    .map(stem);
}

function stem(token) {
  if (token.length > 4 && token.endsWith("ies"))
    return `${token.slice(0, -3)}y`;
  if (token.length > 4 && token.endsWith("es") && /(ss|x|ch|sh)es$/.test(token))
    return token.slice(0, -2);
  if (token.length > 3 && token.endsWith("s") && !token.endsWith("ss"))
    return token.slice(0, -1);
  return token;
}
