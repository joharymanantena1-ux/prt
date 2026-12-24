/* Tous les textes de l'interface en français. `en.ts` a la même forme :
   TypeScript signale une clé oubliée. Les textes des projets sont dans
   src/data/projects.ts. */
export const fr = {
  meta: {
    title: "Johary Manantena | Software Engineer · AI Enthusiast",
    description:
      "Johary Manantena, Software Engineer · AI Enthusiast à Antananarivo, Madagascar. Applications web et mobiles avec React, Node.js, TypeScript, Laravel et Spring Boot.",
  },
  nav: {
    skipLink: "Aller au contenu",
    home: "JM, retour à l’accueil",
    main: "Navigation principale",
    projects: "Projets",
    about: "À propos",
    skills: "Compétences",
    contact: "Me contacter",
    menu: "Menu",
    openMenu: "Ouvrir le menu",
    closeMenu: "Fermer le menu",
    /* Dans la langue proposée : c'est elle que le lien ouvre. */
    otherLang: "EN",
    otherLangName: "EN, English version",
  },
  hero: {
    role: "Software Engineer",
    accent: "AI Enthusiast",
    photoAlt: "Johary Manantena, Software Engineer · AI Enthusiast",
  },
  projects: {
    title: "Projets",
    view: "Voir le projet",
    illustration: "Illustration, pas une capture du produit",
    drawing: "Illustration",
    previousProject: "Projet précédent",
    nextProject: "Projet suivant",
    challenge: "Enjeu",
    contribution: "Contribution",
    outcome: "Résultat",
    stack: "Technologies du projet",
    visit: "Voir le site",
    previous: "Précédent",
    next: "Suivant",
    close: "Fermer",
    browse: "Passer d’un projet à l’autre",
    others: "Autres projets",
    showAll: "Tout afficher",
    showLess: "Réduire",
    newTab: "nouvel onglet",
  },
  about: {
    title: "À propos",
    before: "Je développe des applications ",
    accent: "de bout en bout",
    after:
      " à Antananarivo, et je me forme à l’intelligence artificielle, à l’ESTIA et avec Google Cloud.",
    cv: "Télécharger mon CV",
    path: "Parcours",
    steps: [
      {
        when: "Depuis avr. 2026",
        where: "Regard & Beauty, pour BeautyBay",
        what: "Développeur",
      },
      {
        when: "Janv. à mars 2026",
        where: "Levitation",
        what: "Développeur frontend",
      },
      {
        when: "Sept. à déc. 2025",
        where: "Konecta Madagascar",
        what: "Stage",
      },
      {
        when: "En cours",
        where: "ESTIA, en ligne",
        what: "Master BIHAR",
      },
      {
        when: "2022 à 2025",
        where: "IT-University",
        what: "Licence en informatique",
      },
    ],
  },
  skills: {
    title: "Compétences",
    label: "Technologies utilisées",
    pause: "Mettre en pause",
    play: "Relancer",
  },
  contact: {
    title: "Parlons-en.",
    line: "Une équipe à rejoindre, un produit à faire évoluer ou une idée à concrétiser.",
    write: "M’écrire",
    /* Objet du message, déjà rempli. */
    subject: "Contact depuis votre portfolio",
    copy: "Copier l’adresse",
    copied: "Adresse copiée",
  },
  cookies: {
    label: "Consentement aux cookies",
    /* En deux lignes : la place libre dans la barre est comptée. */
    text: "Mesure d’audience\nGoogle Analytics\u00a0?",
    refuse: "Refuser",
    accept: "Accepter",
    settings: "Cookies",
  },
  footer: { top: "Retour en haut" },
  crash: {
    title: "La page n’a pas pu s’afficher.",
    reload: "Recharger",
  },
};

export type Dict = typeof fr;
