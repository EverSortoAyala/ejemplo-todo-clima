import { resolve, sep } from "node:path";

const RAIZ = resolve(import.meta.dir);
const PUBLICO = resolve(RAIZ, "public");
const PUERTO = Number(process.env.PORT ?? 3000);

const RUTAS_VENDOR = [
  {
    prefijo: "/vendor/bootstrap/",
    base: resolve(RAIZ, "node_modules", "bootstrap", "dist"),
  },
  {
    prefijo: "/vendor/bootstrap-icons/",
    base: resolve(RAIZ, "node_modules", "bootstrap-icons", "font"),
  },
];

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

    const vendor = RUTAS_VENDOR.find(({ prefijo }) => ruta.startsWith(prefijo));
    const base = vendor ? vendor.base : PUBLICO;
    const relativa = vendor ? ruta.slice(vendor.prefijo.length) : `.${ruta}`;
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
