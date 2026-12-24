export const EMAIL =
  import.meta.env.VITE_CONTACT_EMAIL ?? "andrianmanantena@gmail.com";
export const LINKEDIN =
  "https://www.linkedin.com/in/johary-andrianjafinoro-73b29b3a3";
export const GITHUB = "https://github.com/joharymanantena1-ux";

const raw = import.meta.env.VITE_CONTACT_PHONE ?? "+261 38 46 090 25";
/** Pour le lien tel:, sans espaces. */
export const PHONE_TEL = raw.replace(/[^\d+]/g, "");
const groups = PHONE_TEL.match(/^\+261(\d{2})(\d{2})(\d{3})(\d{2})$/);
/** Pour l'écran, regroupé à la malgache. */
export const PHONE = groups ? `+261 ${groups.slice(1).join(" ")}` : raw;
