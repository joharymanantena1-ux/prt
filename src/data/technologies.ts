import aws from "@/assets/tech/aws.svg";
import docker from "@/assets/tech/docker.svg";
import graphql from "@/assets/tech/graphql.svg";
import javascript from "@/assets/tech/javascript.svg";
import laravel from "@/assets/tech/laravel.svg";
import mysql from "@/assets/tech/mysql.svg";
import n8n from "@/assets/tech/n8n.svg";
import nodejs from "@/assets/tech/nodejs.svg";
import postgresql from "@/assets/tech/postgresql.svg";
import python from "@/assets/tech/python.svg";
import reactNative from "@/assets/tech/react-native.svg";
import react from "@/assets/tech/react.svg";
import shopify from "@/assets/tech/shopify.svg";
import springBoot from "@/assets/tech/spring-boot.svg";
import symfony from "@/assets/tech/symfony.svg";
import typescript from "@/assets/tech/typescript.svg";

export interface Technology {
  name: string;
  logo: string;
  /** Taille dans une case de 120 px, réglée pour que tous les logos aient le
   *  même poids à l'œil : un logo plein est plus petit qu'un logo au trait. */
  width: number;
  height: number;
}

/** Technologies réellement utilisées. Une liste par rangée. */
export const technologies: [Technology[], Technology[]] = [
  [
    { name: "TypeScript", logo: typescript, width: 50, height: 50 },
    { name: "React", logo: react, width: 64, height: 57 },
    { name: "Node.js", logo: nodejs, width: 57, height: 65 },
    { name: "Python", logo: python, width: 50, height: 60 },
    { name: "Laravel", logo: laravel, width: 65, height: 67 },
    { name: "MySQL", logo: mysql, width: 65, height: 64 },
    { name: "Docker", logo: docker, width: 67, height: 41 },
    { name: "Shopify", logo: shopify, width: 50, height: 57 },
  ],
  [
    { name: "JavaScript", logo: javascript, width: 50, height: 50 },
    { name: "React Native", logo: reactNative, width: 64, height: 57 },
    { name: "GraphQL", logo: graphql, width: 58, height: 65 },
    { name: "Spring Boot", logo: springBoot, width: 57, height: 51 },
    { name: "Symfony", logo: symfony, width: 54, height: 54 },
    { name: "PostgreSQL", logo: postgresql, width: 53, height: 55 },
    { name: "AWS", logo: aws, width: 76, height: 45 },
    { name: "n8n", logo: n8n, width: 76, height: 30 },
  ],
];
