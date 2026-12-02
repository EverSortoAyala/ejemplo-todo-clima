import { resolve, sep } from "node:path";

const RAIZ = resolve(import.meta.dir);
const PUBLICO = resolve(RAIZ, "public");
const BOOTSTRAP = resolve(RAIZ, "node_modules", "bootstrap", "dist");
const PUERTO = Number(process.env.PORT ?? 3000);

function estaDentro(base: string, ruta: string): boolean {
  const normalizada = resolve(ruta);
  return normalizada === base || normalizada.startsWith(base + sep);
}

const servidor = Bun.serve({
  port: PUERTO,
  async fetch(peticion) {
    if (peticion.method !== "GET" && peticion.method !== "HEAD") {
      return new Response("Método no permitido", { status: 405 });
    }

    let ruta: string;
    try {
      ruta = decodeURIComponent(new URL(peticion.url).pathname);
    } catch {
      return new Response("Solicitud inválida", { status: 400 });
    }

    if (ruta === "/") ruta = "/index.html";

    const esBootstrap = ruta.startsWith("/vendor/bootstrap/");
    const base = esBootstrap ? BOOTSTRAP : PUBLICO;
    const relativa = esBootstrap ? ruta.slice("/vendor/bootstrap/".length) : `.${ruta}`;
    const destino = resolve(base, relativa);

    if (!estaDentro(base, destino)) {
      return new Response("No encontrado", { status: 404 });
    }

    const archivo = Bun.file(destino);
    if (!(await archivo.exists())) {
      return new Response("No encontrado", { status: 404 });
    }

    return new Response(archivo);
  },
});

console.log(`Calendario disponible en http://localhost:${servidor.port}`);
