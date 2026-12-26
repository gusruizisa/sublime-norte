import "server-only";
import { MARCA, pesos } from "./marca";
import { ESTADOS, MENSAJES, numeroPedido, type Estado } from "./pedido";

// Mails automáticos con Resend. Si faltan las claves, no se manda nada y la web sigue andando.
export async function enviarMail(para: string, asunto: string, html: string): Promise<boolean> {
  const clave = process.env.RESEND_API_KEY;
  const de = process.env.MAIL_REMITENTE;
  if (!clave || !de) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${clave}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: de, to: [para], subject: asunto, html }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

function plantilla(titulo: string, cuerpo: string, link: string) {
  return `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#14211e;background:#eef0ec;padding:24px;border-radius:4px">
  <p style="font-weight:bold;font-size:18px;margin:0 0 16px">${MARCA.nombre}</p>
  <h1 style="font-size:22px;margin:0 0 12px">${titulo}</h1>
  <div style="font-size:15px;line-height:1.6">${cuerpo}</div>
  <p style="margin:24px 0"><a href="${link}" style="background:#14211e;color:#eef0ec;padding:12px 20px;border-radius:2px;text-decoration:none">Ver mi pedido</a></p>
  <p style="font-size:12px;color:#4a524f">${MARCA.ciudad}</p></div>`;
}


export async function mailEstado(p: { id: number; nombre: string; email: string; estado: Estado; total: number; link: string }) {
  const titulo = `${numeroPedido(p.id)}: ${ESTADOS[p.estado].nombre}`;
  const cuerpo = `<p>${esc(MENSAJES[p.estado](p.nombre.split(" ")[0]))}</p><p>Total: <strong>${pesos(p.total)}</strong></p>`;
  return enviarMail(p.email, titulo, plantilla(esc(titulo), cuerpo, p.link));
}
