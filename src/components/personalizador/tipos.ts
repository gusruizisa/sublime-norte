export type ElementoImagen = {
  id: string;
  tipo: "imagen";
  img: HTMLImageElement;
  px: { ancho: number; alto: number };
  x: number; // centro, en mm
  y: number;
  ancho: number; // mm
  rot: number; // grados
};

export type ElementoTexto = {
  id: string;
  tipo: "texto";
  texto: string;
  fuente: string; // font-family CSS
  color: string;
  tam: number; // alto de letra en mm
  x: number;
  y: number;
  rot: number;
};

export type Elemento = ElementoImagen | ElementoTexto;

export type Fuente = { nombre: string; familia: string };

export const nuevoId = () => Math.random().toString(36).slice(2, 9);
