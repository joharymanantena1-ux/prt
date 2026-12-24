import type { Bi } from "@/i18n/routes";
import beautybay from "@/assets/logos/beautybay.png";
import fingerInTheNose from "@/assets/logos/finger-in-the-nose.png";
import janeDeBoy from "@/assets/logos/jane-de-boy.png";
import konecta from "@/assets/logos/konecta.png";
import laced from "@/assets/logos/laced.png";
import mimitika from "@/assets/logos/mimitika.png";
import musierParis from "@/assets/logos/musier-paris.png";
import odoo from "@/assets/logos/odoo.png";
import ota from "@/assets/logos/ota.png";
import paulBeuscher from "@/assets/logos/paul-beuscher.png";
import roseInc from "@/assets/logos/rose-inc.png";
import seasonly from "@/assets/logos/seasonly.png";
import theCoolRepublic from "@/assets/logos/the-cool-republic.png";

/* Seulement du travail payé ou en entreprise, décrit sans chiffre ni résultat
   non vérifié. Les logos sont des masques (scripts/generate-logo-masks.mjs). */

/** Les trois projets de la scène. `key` est aussi leur adresse : #levitation. */
export interface Project {
  key: "beautybay" | "levitation" | "konecta";
  name: string;
  line: Bi;
  /** Contexte affiché dans le détail : employeur, rôle, dates. */
  context: Bi;
  problem: Bi;
  contribution: Bi;
  outcome: Bi;
  /** Les trois premières sont affichées dans la scène. */
  technologies: string[];
  mark?: string;
  url?: string;
}

export const projects: Project[] = [
  {
    key: "beautybay",
    name: "BeautyBay",
    line: {
      fr: "Interfaces React et React Native et API GraphQL pour une marque de cosmétiques.",
      en: "React and React Native interfaces and a GraphQL API for a cosmetics brand.",
    },
    context: {
      fr: "Développeur chez Regard & Beauty, depuis avril 2026",
      en: "Developer at Regard & Beauty, since April 2026",
    },
    problem: {
      fr: "Faire évoluer l’expérience cliente d’une marque de cosmétiques sur plusieurs plateformes.",
      en: "Evolve a cosmetics brand’s customer experience across platforms.",
    },
    contribution: {
      fr: "Interfaces React et React Native, API GraphQL et intégration des flux produits, stocks et commandes.",
      en: "React and React Native interfaces, a GraphQL API and integration of product, stock and order flows.",
    },
    outcome: {
      fr: "Des composants partagés et des données synchronisées entre les systèmes métier.",
      en: "Shared components and synchronised data across business systems.",
    },
    technologies: ["React", "React Native", "GraphQL", "TypeScript"],
    mark: beautybay,
    url: "https://www.beautybay.com",
  },
  {
    key: "levitation",
    name: "Levitation",
    line: {
      fr: "Une plateforme pour gérer plusieurs écoles\u00a0: notes, bulletins, facturation.",
      en: "A platform to manage several schools: grades, report cards and billing.",
    },
    context: {
      fr: "Développeur frontend, de janvier à mars 2026",
      en: "Frontend developer, January to March 2026",
    },
    problem: {
      fr: "Réunir la gestion pédagogique et administrative de plusieurs établissements.",
      en: "Bring academic and administrative management together across schools.",
    },
    contribution: {
      fr: "Développement frontend de la plateforme en React\u00a0: notes, bulletins et facturation.",
      en: "Frontend development of the platform in React: grades, report cards and billing.",
    },
    outcome: {
      fr: "Une plateforme multi-établissements livrée en production.",
      en: "A multi-school platform delivered to production.",
    },
    technologies: ["React", "Laravel", "MySQL", "n8n"],
    url: "https://edu.levitation.mg",
  },
  {
    key: "konecta",
    name: "Konecta",
    line: {
      fr: "Un outil pour planifier, optimiser et suivre en temps réel le transport du personnel.",
      en: "A tool to plan, optimise and track staff transport in real time.",
    },
    context: {
      fr: "Stage chez Konecta Madagascar, de juillet à octobre 2025",
      en: "Internship at Konecta Madagascar, July to October 2025",
    },
    problem: {
      fr: "Coordonner le transport du personnel et donner de la visibilité aux équipes.",
      en: "Coordinate staff transport and give teams better visibility.",
    },
    contribution: {
      fr: "Planification, optimisation des trajets avec OSRM et tableaux de bord pour les RH, chauffeurs et administrateurs.",
      en: "Planning, route optimisation with OSRM and dashboards for HR, drivers and administrators.",
    },
    outcome: {
      fr: "Un suivi en temps réel et un reporting adapté à chaque profil.",
      en: "Real-time tracking and reporting tailored to each role.",
    },
    technologies: ["React", "MySQL", "OSRM", "TypeScript"],
    mark: konecta,
  },
];

export interface OtherProject {
  name: string;
  line: Bi;
  category: Bi;
  mark?: string;
  url?: string;
}

const ecommerce: Bi = { fr: "E-commerce", en: "E-commerce" };
const tracking: Bi = { fr: "Suivi publicitaire", en: "Tracking" };

/** Les cinq premiers sont visibles, les autres derrière « Tout afficher ». */
export const otherProjects: OtherProject[] = [
  {
    name: "OTA Server",
    line: {
      fr: "Un serveur qui distribue des mises à jour à distance\u00a0: API Node.js et cloud AWS.",
      en: "A server that delivers over-the-air updates: Node.js API and AWS cloud.",
    },
    category: { fr: "Cloud", en: "Cloud" },
    mark: ota,
  },
  {
    name: "The Cool Republic",
    line: {
      fr: "L’import des produits de designers vers Shopify, automatisé en Python.",
      en: "Designer product imports into Shopify, automated in Python.",
    },
    category: { fr: "Automatisation", en: "Automation" },
    mark: theCoolRepublic,
    url: "https://thecoolrepublic.com",
  },
  {
    name: "Bank File Converter",
    line: {
      fr: "Conversion en Python de fichiers bancaires Odoo, de XML à XLSX et retour.",
      en: "A Python tool that converts Odoo banking files from XML to XLSX and back.",
    },
    category: { fr: "Script", en: "Script" },
    mark: odoo,
  },
  {
    name: "EduContent",
    line: {
      fr: "Une application mobile React Native pour consulter et gérer du contenu éducatif.",
      en: "A React Native mobile app to browse and manage educational content.",
    },
    category: { fr: "Mobile", en: "Mobile" },
  },
  {
    name: "Jane de Boy",
    line: {
      fr: "Un suivi refait\u00a0: GTM, GA4, consentement, conversions serveur et flux produits.",
      en: "Tracking overhaul: GTM, GA4, consent, server-side conversions and product feeds.",
    },
    category: tracking,
    mark: janeDeBoy,
    url: "https://www.janedeboy.com",
  },
  {
    name: "Paul Beuscher",
    line: {
      fr: "Des emails Shopify refaits aux couleurs de la marque, et un nettoyage des doublons.",
      en: "Shopify emails rebuilt in the brand’s colours, plus a script that cleans up duplicates.",
    },
    category: ecommerce,
    mark: paulBeuscher,
    url: "https://www.paul-beuscher.com",
  },
  {
    name: "Finger in the Nose",
    line: {
      fr: "Reprise et correction du frontend d’une boutique Shopify\u00a0: thème Liquid et responsive.",
      en: "Took over and fixed a Shopify store’s frontend: Liquid theme and responsive layout.",
    },
    category: ecommerce,
    mark: fingerInTheNose,
    url: "https://fingerinthenose.com",
  },
  {
    name: "Musier Paris",
    line: {
      fr: "Intégration et finitions du thème d’une boutique Shopify.",
      en: "Theme integration and finishing for a Shopify store.",
    },
    category: ecommerce,
    mark: musierParis,
    url: "https://musier-paris.com",
  },
  {
    name: "Seasonly",
    line: {
      fr: "Le suivi publicitaire d’une boutique Shopify\u00a0: consentement et conversions serveur.",
      en: "Ad tracking for a Shopify store, with consent and server-side conversions.",
    },
    category: tracking,
    mark: seasonly,
    url: "https://seasonly.fr",
  },
  {
    name: "Rose Inc",
    line: {
      fr: "Publicité, consentement par région et flux produits d’une boutique Shopify.",
      en: "Ad integrations, region-based consent and product feeds for a Shopify store.",
    },
    category: tracking,
    mark: roseInc,
    url: "https://www.roseinc.com",
  },
  {
    name: "Mimitika",
    line: {
      fr: "Consentement, conversions publicitaires, données produits et emails authentifiés.",
      en: "Consent, ad conversions, product data and email authentication.",
    },
    category: tracking,
    mark: mimitika,
    url: "https://www.mimitika.com",
  },
  {
    name: "Laced",
    line: {
      fr: "Des conversions Google Ads fiabilisées et un grand catalogue Merchant Center.",
      en: "Reliable Google Ads conversions and a large Merchant Center catalogue.",
    },
    category: tracking,
    mark: laced,
    url: "https://www.laced.com",
  },
];

/** Bandeau des compétences : technologies réellement utilisées. */
export const technologies = [
  "TypeScript",
  "JavaScript",
  "React",
  "React Native",
  "Node.js",
  "GraphQL",
  "Python",
  "Laravel",
  "Symfony",
  "Spring Boot",
  "MySQL",
  "PostgreSQL",
  "Docker",
  "AWS",
  "Shopify",
  "n8n",
];
