"use client";

import { useSyncExternalStore } from "react";

// Carrito en el navegador. Las líneas van en localStorage; el diseño a 300 dpi (varios MB)
// va en IndexedDB, que aguanta archivos grandes.
export type ItemCarrito = {
  id: string;
  slug: string;
  opciones: Record<string, string>;
  cantidad: number;
  vista?: string; // JPG chiquito (data URL) para mostrar
  conDiseno: boolean; // true si hay PNG guardado en IndexedDB con este id
};

const CLAVE = "sn-carrito";
const oyentes = new Set<() => void>();
let cache: ItemCarrito[] | null = null;
const VACIO: ItemCarrito[] = [];

function leer(): ItemCarrito[] {
  if (cache) return cache;
  try {
    cache = JSON.parse(localStorage.getItem(CLAVE) ?? "[]");
  } catch {
    cache = [];
  }
  return cache!;
}

function guardar(items: ItemCarrito[]) {
  cache = items;
  try {
    localStorage.setItem(CLAVE, JSON.stringify(items));
  } catch {
    // Sin lugar: sacamos las vistas previas y reintentamos
    localStorage.setItem(CLAVE, JSON.stringify(items.map((i) => ({ ...i, vista: undefined }))));
  }
  oyentes.forEach((f) => f());
}

function suscribir(f: () => void) {
  oyentes.add(f);
  const alCambiar = (e: StorageEvent) => {
    if (e.key === CLAVE) { cache = null; f(); }
  };
  window.addEventListener("storage", alCambiar);
  return () => { oyentes.delete(f); window.removeEventListener("storage", alCambiar); };
}

export function useCarrito(): ItemCarrito[] {
  return useSyncExternalStore(suscribir, leer, () => VACIO);
}

export const nuevoIdItem = () => crypto.randomUUID();

export function agregarAlCarrito(item: ItemCarrito) {
  guardar([...leer(), item]);
}

export function cambiarCantidad(id: string, cantidad: number) {
  guardar(leer().map((i) => (i.id === id ? { ...i, cantidad } : i)));
}

export async function quitarDelCarrito(id: string) {
  guardar(leer().filter((i) => i.id !== id));
  await borrarDiseno(id).catch(() => {});
}

export async function vaciarCarrito() {
  const items = leer();
  guardar([]);
  await Promise.all(items.map((i) => borrarDiseno(i.id).catch(() => {})));
}

// ── IndexedDB ──
function abrir(): Promise<IDBDatabase> {
  return new Promise((ok, mal) => {
    const r = indexedDB.open("sublime-norte", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("disenos");
    r.onsuccess = () => ok(r.result);
    r.onerror = () => mal(r.error);
  });
}

async function tx<T>(modo: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await abrir();
  return new Promise((ok, mal) => {
    const r = f(db.transaction("disenos", modo).objectStore("disenos"));
    r.onsuccess = () => ok(r.result);
    r.onerror = () => mal(r.error);
  });
}

export const guardarDiseno = (id: string, png: Blob) => tx("readwrite", (s) => s.put(png, id));
export const leerDiseno = (id: string) => tx<Blob | undefined>("readonly", (s) => s.get(id));
export const borrarDiseno = (id: string) => tx("readwrite", (s) => s.delete(id));
