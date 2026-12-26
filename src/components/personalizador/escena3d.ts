import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { prepararEstudio, sombraContacto } from "./estudio";

export type VistaCamara = "frente" | "asa" | "costado" | "arriba";
export type Mando = { vista: VistaCamara; n: number }; // n cambia para repetir la misma vista

/**
 * Escena compartida por los visores 3D: luces, cámara que gira sola,
 * controles para arrastrar y (en modo libre) acercar, y vistas rápidas.
 */
export function montarEscena(el: HTMLElement, { libre, giro = 0, angulo = 0 }: { libre: boolean; giro?: number; angulo?: number }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  el.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camara = new THREE.PerspectiveCamera(32, 1, 1, 8000);
  camara.position.set(Math.sin(angulo), 0.18, Math.cos(angulo)).normalize().multiplyScalar(300);

  prepararEstudio(renderer, scene);
  let sombra: THREE.Mesh | null = null;

  const controles = new OrbitControls(camara, renderer.domElement);
  controles.enablePan = false;
  controles.enableDamping = true;
  controles.enableZoom = libre;
  controles.minPolarAngle = libre ? 0.05 : Math.PI / 3;
  controles.maxPolarAngle = libre ? Math.PI - 0.05 : Math.PI / 1.9;

  const quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const girar = { quiere: !quieto };
  controles.autoRotate = girar.quiere;
  controles.autoRotateSpeed = libre ? 1.4 : 2.2;

  let reanudar = 0;
  const objetivo: { v: { theta: number; phi: number } | null } = { v: null };
  controles.addEventListener("start", () => {
    window.clearTimeout(reanudar);
    controles.autoRotate = false;
    objetivo.v = null;
  });
  controles.addEventListener("end", () => {
    reanudar = window.setTimeout(() => (controles.autoRotate = girar.quiere), 2500);
  });

  // Distancia para que el objeto entre entero en pantalla
  let radio = 100;
  const encuadrar = () => {
    const mitad = THREE.MathUtils.degToRad(camara.fov / 2);
    const horizontal = Math.atan(Math.tan(mitad) * camara.aspect);
    const d = (radio * 1.08) / Math.sin(Math.min(mitad, horizontal));
    camara.position.setLength(d);
    controles.minDistance = d * 0.45;
    controles.maxDistance = d * 1.8;
  };

  const ajustar = () => {
    const w = el.clientWidth, h = el.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    camara.aspect = w / h;
    camara.updateProjectionMatrix();
    encuadrar();
  };
  const obs = new ResizeObserver(ajustar);
  obs.observe(el);

  let raf = 0;
  const loop = () => {
    if (objetivo.v) {
      // Gira alrededor del objeto sin acercarse: interpola ángulos, no posiciones
      const esf = new THREE.Spherical().setFromVector3(camara.position);
      let dTheta = objetivo.v.theta - esf.theta;
      dTheta = Math.atan2(Math.sin(dTheta), Math.cos(dTheta));
      const dPhi = objetivo.v.phi - esf.phi;
      esf.theta += dTheta * 0.12;
      esf.phi += dPhi * 0.12;
      camara.position.setFromSpherical(esf);
      if (Math.abs(dTheta) < 0.002 && Math.abs(dPhi) < 0.002) objetivo.v = null;
    }
    controles.update();
    renderer.render(scene, camara);
    raf = requestAnimationFrame(loop);
  };
  loop();

  return {
    renderer,
    scene,
    /** Centra el objeto y ajusta la cámara a su tamaño. */
    encuadrarObjeto(obj: THREE.Object3D) {
      const caja = new THREE.Box3().setFromObject(obj);
      if (caja.isEmpty()) return; // todavía cargando
      obj.position.set(0, 0, 0);
      caja.setFromObject(obj);
      const centro = caja.getCenter(new THREE.Vector3());
      obj.position.sub(centro);
      const tam = caja.getSize(new THREE.Vector3());
      // Mantener el producto grande de frente y dejar margen para el giro lateral.
      const diagonal = Math.hypot(tam.x, tam.z);
      const anchoGiro = Math.min(diagonal, 1.06 * Math.max(tam.x, tam.z));
      radio = Math.max(tam.y, anchoGiro) * 0.57;
      if (sombra) {
        scene.remove(sombra);
        sombra.geometry.dispose();
        const material = sombra.material as THREE.MeshBasicMaterial;
        material.map?.dispose();
        material.dispose();
      }
      sombra = sombraContacto(Math.max(tam.x, tam.z) * 1.5, Math.max(tam.z, tam.x * 0.45) * 1.5);
      sombra.position.y = -tam.y / 2 - 0.5;
      scene.add(sombra);
      ajustar();
    },
    setGirando(si: boolean) {
      girar.quiere = si && !quieto;
      controles.autoRotate = girar.quiere;
    },
    irA(vista: VistaCamara) {
      const a = {
        frente: { theta: 0, phi: 1.42 },
        costado: { theta: -Math.PI / 2, phi: 1.42 },
        asa: { theta: Math.PI, phi: 1.42 },
        arriba: { theta: 0, phi: 0.35 },
      }[vista];
      controles.autoRotate = false;
      objetivo.v = { theta: a.theta + giro, phi: a.phi };
    },
    destruir() {
      cancelAnimationFrame(raf);
      window.clearTimeout(reanudar);
      obs.disconnect();
      controles.dispose();
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => {
            (m as THREE.MeshStandardMaterial).map?.dispose();
            m.dispose();
          });
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
