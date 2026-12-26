import type { Metadata } from "next";
import { Panel } from "@/components/panel/Panel";

export const metadata: Metadata = { title: "Panel de pedidos", robots: { index: false, follow: false } };

export default function PanelPagina() {
  return <Panel />;
}
