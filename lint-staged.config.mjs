export default {
  "*.{js,mjs,cjs,jsx,ts,mts,cts,tsx}": [
    "bun run graph:ensure && oxlint --fix --quiet",
    "oxfmt --write",
  ],
  "*.{json,jsonc,css,scss,md,mdx,html,astro}": "oxfmt --write",
};
