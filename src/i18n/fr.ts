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
    line: "Je transforme les besoins métier en applications web et mobiles.",
    place: "Antananarivo, Madagascar · UTC+3",
    photoAlt: "Johary Manantena, Software Engineer · AI Enthusiast",
  },
  projects: {
    title: "Projets",
    view: "Voir le projet",
    illustration: "Illustration, pas une capture du produit",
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
    before:
      "Je suis software engineer à Antananarivo et je développe des applications ",
    accent: "de bout en bout",
    after:
      ", du modèle de données à l’écran. Éducation, logistique, e-\u2060commerce\u00a0: je commence par comprendre les personnes et leurs usages. En parallèle, je me forme à l’intelligence artificielle, à l’ESTIA et avec Google Cloud.",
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
        when: "Juil. à oct. 2025",
        where: "Konecta Madagascar",
        what: "Stage",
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
    copy: "Copier l’adresse",
    copied: "Adresse copiée",
    phone: "Téléphone",
    form: "Formulaire de contact",
    required: "Tous les champs sont obligatoires.",
    name: "Nom",
    email: "Email",
    message: "Message",
    messageHint: "Un poste, un projet, une question",
    consent:
      "J’accepte que mon nom, mon email et mon message servent uniquement à me répondre. Ils sont enregistrés chez Google.",
    send: "Envoyer",
    sending: "Envoi en cours…",
    success:
      "Merci, votre message est envoyé. Je vous réponds dès que possible.",
    errors: {
      name: "Écrivez votre nom.",
      email: "Vérifiez l’adresse email, par exemple nom@domaine.com.",
      message: "Écrivez votre message.",
      consent: "Cochez cette case pour envoyer le message.",
      missing_fields: "Il manque votre nom, votre email ou votre message.",
      too_long: "Le message est trop long. Raccourcissez-le, puis réessayez.",
      rate_limited:
        "Trop de messages envoyés en peu de temps. Réessayez dans dix minutes ou écrivez-moi par email.",
      timeout:
        "La réponse tarde trop, et je ne sais pas si le message est arrivé. Écrivez-moi plutôt par email.",
      network:
        "Le message n’est pas parti. Vérifiez votre connexion, puis réessayez.",
      generic:
        "Le message n’est pas parti. Réessayez ou écrivez-moi par email.",
    },
  },
  cookies: {
    label: "Consentement aux cookies",
    text: "Mesurer les visites avec Google Analytics\u00a0?",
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
