// The same for "npm start", which calls one function for both.

import { Fragment, jsx, jsxs } from './jsx-runtime';

export { Fragment };
export const jsxDEV = (type, props, key, several) => (several ? jsxs : jsx)(type, props, key);
