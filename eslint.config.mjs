import next from "eslint-config-next/core-web-vitals";
import ts from "eslint-config-next/typescript";
const config = [
  ...next,
  ...ts,
  { ignores: [".local/**", "db/migrations/**", "public/scanner/**"] },
];

export default config;
