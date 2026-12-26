import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/**
 * Luz de estudio de producto para todos los visores 3D: reflejos suaves de un cuarto
 * blanco (para que la cerámica y la tela se vean reales), una luz principal arriba
 * a la izquierda, un contraluz y un relleno muy bajo. Colores sin lavar (tone mapping neutro).
 */
export function prepararEstudio(renderer: THREE.WebGLRenderer, scene: THREE.Scene) {
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 0.82;
  const pm = new THREE.PMREMGenerator(renderer);
  const ambiente = new RoomEnvironment();
  scene.environment = pm.fromScene(ambiente, 0.04).texture;
  scene.environmentIntensity = 0.44;
  ambiente.dispose();
  pm.dispose();

  // Luz principal arriba a la izquierda: da volumen (un lado más claro que el otro)
  const principal = new THREE.DirectionalLight(0xfffbf5, 1.6);
  principal.position.set(-220, 260, 200);
  scene.add(principal);
  // Contraluz fría del otro lado: dibuja el borde y separa el objeto del fondo
  const contra = new THREE.DirectionalLight(0xeef3ff, 0.7);
  contra.position.set(240, 120, -160);
  scene.add(contra);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xe8e4da, 0.25));
}

/** Sombra de contacto: un degradé suave bajo el objeto, como en las fotos de producto. */
export function sombraContacto(ancho: number, profundo = ancho) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  const d = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  d.addColorStop(0, "rgba(28, 35, 33, 0.38)");
  d.addColorStop(0.45, "rgba(28, 35, 33, 0.16)");
  d.addColorStop(1, "rgba(28, 35, 33, 0)");
  g.fillStyle = d;
  g.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  const plano = new THREE.Mesh(
    new THREE.PlaneGeometry(ancho, profundo),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }),
  );
  plano.rotation.x = -Math.PI / 2;
  plano.renderOrder = -1;
  return plano;
}
