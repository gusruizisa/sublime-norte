// Datos públicos de la marca. El número de WhatsApp no es secreto, pero va en
// variable de entorno para poder cambiarlo sin tocar código.
export const MARCA = {
  nombre: "Sublime Norte",
  ciudad: "Tucumán",
  instagram: "sublimenorte",
  plazo: "2 a 4 días hábiles",
};

export function numeroWhatsApp(): string | null {
  const n = process.env.NEXT_PUBLIC_WHATSAPP_NUMERO?.replace(/\D/g, "");
  return n && n.length >= 10 ? n : null;
}

/** Link a WhatsApp con el mensaje ya escrito. Devuelve null si falta configurar el número. */
export function linkWhatsApp(mensaje: string): string | null {
  const n = numeroWhatsApp();
  return n ? `https://wa.me/${n}?text=${encodeURIComponent(mensaje)}` : null;
}

export const pesos = (n: number) =>
  new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 }).format(n);
