/* Le stockage du navigateur peut être bloqué : lire ou écrire ne doit jamais
   faire tomber la page. */
export const storage = {
  get(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key: string, value: string) {
    try {
      localStorage.setItem(key, value);
    } catch {
      /* Le choix vaudra pour cette page seulement. */
    }
  },
};
