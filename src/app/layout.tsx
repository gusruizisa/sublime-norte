import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Revelar } from "@/components/Revelar";
import "./globals.css";

// Archivo variable con eje de ancho: normal para leer, ancha (125 %) para los títulos del afiche
const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin"], axes: ["wdth"] });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITIO_URL ?? "http://localhost:3000"),
  title: {
    default: "Sublime Norte · Tazas, remeras y regalos personalizados en Tucumán",
    template: "%s · Sublime Norte",
  },
  description:
    "Tazas, remeras, buzos, gorras, almohadones, mousepads e imanes con tu foto, tu frase o tu logo. Hechos en Tucumán. Envíos a todo el país.",
  openGraph: { locale: "es_AR", siteName: "Sublime Norte", type: "website" },
};

export const viewport: Viewport = { themeColor: "#a9c8c4" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-AR" className={`${archivo.variable} antialiased`}>
      <body className="min-h-dvh flex flex-col">
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
        <Revelar />
      </body>
    </html>
  );
}
