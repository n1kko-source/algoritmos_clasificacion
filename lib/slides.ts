import { AMES, GLASS, INK, WISCONSIN } from "@/lib/theme";

export type Slide = {
  title: string;
  steps: number;
  accent: string;
};

export const slides: Slide[] = [
  { title: "Práctica 2", steps: 1, accent: INK },
  { title: "Metodología", steps: 5, accent: INK },
  { title: "Glass. Clases y modelos", steps: 5, accent: GLASS },
  { title: "Glass. Diez semillas", steps: 11, accent: GLASS },
  { title: "Glass. Selección", steps: 4, accent: GLASS },
  { title: "Wisconsin. Clases y modelos", steps: 4, accent: WISCONSIN },
  { title: "Wisconsin. Selector", steps: 3, accent: WISCONSIN },
  { title: "Ames. Clases y tiempo", steps: 5, accent: AMES },
  { title: "Ames. Modelos", steps: 5, accent: AMES },
  { title: "Tres ganadores", steps: 3, accent: INK },
  { title: "Qué se repite", steps: 3, accent: INK },
  { title: "Mejores clasificadores", steps: 1, accent: INK },
  { title: "Mejores evaluadores", steps: 1, accent: INK },
  { title: "Mejores búsquedas", steps: 1, accent: INK },
  { title: "Cuatro lecciones", steps: 4, accent: INK },
  { title: "Cierre", steps: 1, accent: INK },
];

export const totalSlides = slides.length;
