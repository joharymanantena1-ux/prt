import type { Config } from "tailwindcss";

/* Tailwind ne sert qu'à la remise à zéro et à `sr-only`. Les styles et les
   couleurs du site sont écrits dans src/index.css. */
export default {
  content: ["./src/**/*.tsx"],
} satisfies Config;
