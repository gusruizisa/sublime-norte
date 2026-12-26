"use client";

import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type Ref } from "react";
import Konva from "konva";
import { Stage, Layer, Group, Rect, Circle, Image as KImage, Text as KText, Transformer, Line } from "react-konva";
import type { Elemento } from "./tipos";
import type { Plantilla } from "@/lib/plantillas";
import { MARGEN_SEGURO } from "@/lib/plantillas";

export type LienzoApi = {
  /** Renderiza solo el área de impresión a `pxPorMm` píxeles por milímetro. */
  exportar: (pxPorMm: number) => HTMLCanvasElement | null;
};

type Props = {
  plantilla: Plantilla;
  elementos: Elemento[];
  fondo: string;
  seleccionado: string | null;
  onSeleccionar: (id: string | null) => void;
  onCambiar: (id: string, cambios: Partial<Elemento>) => void;
  ref?: Ref<LienzoApi>;
};

export function Lienzo({ plantilla, elementos, fondo, seleccionado, onSeleccionar, onCambiar, ref }: Props) {
  const caja = useRef<HTMLDivElement>(null);
  const capa = useRef<Konva.Layer>(null);
  const tr = useRef<Konva.Transformer>(null);
  const [anchoPx, setAnchoPx] = useState(320);
  const escala = anchoPx / plantilla.ancho; // px de pantalla por mm
  const altoPx = plantilla.alto * escala;

  useLayoutEffect(() => {
    const el = caja.current!;
    // Ocupa el ancho disponible, sin pasar del 70 % del alto de la pantalla
    const medir = () => {
      const tope = (Math.max(320, window.innerHeight * 0.7) * plantilla.ancho) / plantilla.alto;
      setAnchoPx(Math.max(200, Math.floor(Math.min(el.clientWidth, tope))));
    };
    const obs = new ResizeObserver(medir);
    obs.observe(el);
    return () => obs.disconnect();
  }, [plantilla.ancho, plantilla.alto]);

  // Enganchar el transformador al elemento elegido
  useEffect(() => {
    const t = tr.current;
    if (!t) return;
    const nodo = seleccionado ? capa.current?.findOne(`#${seleccionado}`) : null;
    t.nodes(nodo ? [nodo] : []);
    t.getLayer()?.batchDraw();
  }, [seleccionado, elementos]);

  useImperativeHandle(ref, () => ({
    exportar(pxPorMm) {
      const l = capa.current;
      if (!l) return null;
      return l.toCanvas({ x: 0, y: 0, width: anchoPx, height: altoPx, pixelRatio: pxPorMm / escala });
    },
  }), [anchoPx, altoPx, escala]);

  const recorte = (ctx: Konva.Context) => {
    if (plantilla.forma === "circulo") ctx.arc(plantilla.ancho / 2, plantilla.alto / 2, plantilla.ancho / 2, 0, Math.PI * 2);
    else ctx.rect(0, 0, plantilla.ancho, plantilla.alto);
  };

  const m = MARGEN_SEGURO;
  return (
    <div ref={caja} className="mx-auto w-full touch-none select-none" style={{ height: altoPx, maxWidth: "100%" }}>
      <div className="mx-auto" style={{ width: anchoPx }}>
      <Stage
        width={anchoPx}
        height={altoPx}
        onMouseDown={(e) => e.target === e.target.getStage() && onSeleccionar(null)}
        onTouchStart={(e) => e.target === e.target.getStage() && onSeleccionar(null)}
      >
        {/* Capa del diseño: es lo único que se exporta */}
        <Layer ref={capa} scaleX={escala} scaleY={escala}>
          <Group clipFunc={recorte}>
            <Rect width={plantilla.ancho} height={plantilla.alto} fill={fondo} onMouseDown={() => onSeleccionar(null)} onTap={() => onSeleccionar(null)} />
            {elementos.map((el) => (
              <Nodo key={el.id} el={el} onSeleccionar={onSeleccionar} onCambiar={onCambiar} />
            ))}
          </Group>
        </Layer>
        {/* Guías: no se imprimen */}
        <Layer scaleX={escala} scaleY={escala} listening={false}>
          {plantilla.forma === "circulo" ? (
            <Circle x={plantilla.ancho / 2} y={plantilla.alto / 2} radius={plantilla.ancho / 2 - m} stroke="#e8505b" strokeWidth={0.4} dash={[2, 2]} />
          ) : (
            <Rect x={m} y={m} width={plantilla.ancho - 2 * m} height={plantilla.alto - 2 * m} stroke="#e8505b" strokeWidth={0.4} dash={[2, 2]} />
          )}
          <Line points={[plantilla.ancho / 2, 0, plantilla.ancho / 2, plantilla.alto]} stroke="#14211e" opacity={0.12} strokeWidth={0.3} />
        </Layer>
        <Layer>
          <Transformer
            ref={tr}
            keepRatio
            rotationSnaps={[0, 90, 180, 270]}
            enabledAnchors={["top-left", "top-right", "bottom-left", "bottom-right"]}
            anchorSize={18}
            anchorCornerRadius={9}
            anchorStroke="#14211e"
            anchorFill="#ffffff"
            borderStroke="#14211e"
            rotateAnchorOffset={28}
            boundBoxFunc={(viejo, nuevo) => (nuevo.width < 12 || nuevo.height < 12 ? viejo : nuevo)}
          />
        </Layer>
      </Stage>
      </div>
    </div>
  );
}

function Nodo({ el, onSeleccionar, onCambiar }: { el: Elemento; onSeleccionar: (id: string) => void; onCambiar: Props["onCambiar"] }) {
  const ref = useRef<Konva.Text>(null);
  const comun = {
    id: el.id,
    x: el.x,
    y: el.y,
    rotation: el.rot,
    draggable: true,
    onMouseDown: () => onSeleccionar(el.id),
    onTap: () => onSeleccionar(el.id),
    onDragStart: () => onSeleccionar(el.id),
    onDragEnd: (e: Konva.KonvaEventObject<DragEvent>) => onCambiar(el.id, { x: e.target.x(), y: e.target.y() }),
  };

  // El texto se centra en (x, y): hay que medirlo después de dibujarlo
  useLayoutEffect(() => {
    const t = ref.current;
    if (!t) return;
    t.offsetX(t.width() / 2);
    t.offsetY(t.height() / 2);
    t.getLayer()?.batchDraw();
  });

  if (el.tipo === "imagen") {
    const alto = (el.ancho * el.px.alto) / el.px.ancho;
    return (
      <KImage
        {...comun}
        image={el.img}
        width={el.ancho}
        height={alto}
        offsetX={el.ancho / 2}
        offsetY={alto / 2}
        onTransformEnd={(e) => {
          const n = e.target;
          const k = n.scaleX();
          n.scaleX(1);
          n.scaleY(1);
          onCambiar(el.id, { ancho: el.ancho * k, rot: n.rotation(), x: n.x(), y: n.y() });
        }}
      />
    );
  }
  return (
    <KText
      {...comun}
      ref={ref}
      text={el.texto || " "}
      fontFamily={el.fuente}
      fontSize={el.tam}
      fill={el.color}
      align="center"
      lineHeight={1.1}
      onTransformEnd={(e) => {
        const n = e.target;
        const k = n.scaleY();
        n.scaleX(1);
        n.scaleY(1);
        onCambiar(el.id, { tam: el.tam * k, rot: n.rotation(), x: n.x(), y: n.y() });
      }}
    />
  );
}
