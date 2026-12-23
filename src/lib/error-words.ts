// The words of the two error screens, apart from the rest (src/lib/words.ts holds them as `error`): an error screen
// is a client component, and this keeps the site's other words out of every page's script.

import { w } from "./pair";

export const ERROR_WORDS = {
  title: w("Something broke on this page", "Ada yang tidak beres di halaman ini"),
  body: w("An unexpected error stopped this page{ref}. Try again, or go back to the home page.", "Kesalahan tak terduga menghentikan halaman ini{ref}. Coba lagi, atau kembali ke beranda."),
  retry: w("Try again", "Coba lagi"),
  home: w("Back to home", "Kembali ke beranda"),
} as const;
