import next from "eslint-config-next";

const eslintConfig = [
  ...next,
  {
    rules: {
      // Intentional patterns: fetch-on-mount, debounce sync, prop->state mirror.
      "react-hooks/set-state-in-effect": "off",
    },
  },
  { ignores: [".next/**", "node_modules/**"] },
];

export default eslintConfig;
