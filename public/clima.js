export const UMBRAL_LLUVIA_ALTA = 60;
export const UMBRAL_LLUVIA_MEDIA = 30;
export const DURACION_CACHE_MS = 30 * 60 * 1000;

export const UBICACION_RESPALDO = {
  latitud: 13.6929,
  longitud: -89.2182,
  nombre: "San Salvador",
  origen: "respaldo",
};

const CLAVE_CLIMA = "calendario.clima.v1";
const URL_PRONOSTICO = "https://api.open-meteo.com/v1/forecast";

export function nivelLluvia(probabilidad) {
  if (typeof probabilidad !== "number" || !Number.isFinite(probabilidad)) return "baja";
  if (probabilidad >= UMBRAL_LLUVIA_ALTA) return "alta";
  if (probabilidad >= UMBRAL_LLUVIA_MEDIA) return "media";
  return "baja";
}

export function descripcionCodigo(codigo) {
  if (codigo === 0) return { emoji: "☀️", etiqueta: "Despejado" };
  if (codigo === 1) return { emoji: "🌤️", etiqueta: "Mayormente despejado" };
  if (codigo === 2) return { emoji: "⛅", etiqueta: "Parcialmente nublado" };
  if (codigo === 3) return { emoji: "☁️", etiqueta: "Nublado" };
  if (codigo === 45 || codigo === 48) return { emoji: "🌫️", etiqueta: "Niebla" };
  if (codigo >= 51 && codigo <= 57) return { emoji: "🌦️", etiqueta: "Llovizna" };
  if (codigo >= 61 && codigo <= 67) return { emoji: "🌧️", etiqueta: "Lluvia" };
  if (codigo >= 71 && codigo <= 77) return { emoji: "🌨️", etiqueta: "Nieve" };
  if (codigo >= 80 && codigo <= 82) return { emoji: "🌧️", etiqueta: "Chubascos" };
  if (codigo === 85 || codigo === 86) return { emoji: "🌨️", etiqueta: "Chubascos de nieve" };
  if (codigo === 95) return { emoji: "⛈️", etiqueta: "Tormenta" };
  if (codigo === 96 || codigo === 99) return { emoji: "⛈️", etiqueta: "Tormenta con granizo" };
  return { emoji: "🌡️", etiqueta: "Sin datos" };
}

export function resumenClima(dia) {
  const { emoji, etiqueta } = descripcionCodigo(dia.codigo);
  const probabilidad = Number.isFinite(dia.probabilidad) ? dia.probabilidad : null;
  const nivel = nivelLluvia(probabilidad);

  let emojiFinal = emoji;
  let texto;

  if (nivel === "alta") {
    emojiFinal = "🌧️";
    texto = `Lluvia muy probable (${probabilidad}%)`;
  } else if (nivel === "media") {
    emojiFinal = "🌦️";
    texto = `Posible lluvia (${probabilidad}%)`;
  } else if (probabilidad !== null) {
    texto = `${etiqueta} · ${probabilidad}% de lluvia`;
  } else {
    texto = etiqueta;
  }

  const temperaturas =
    Number.isFinite(dia.tMin) && Number.isFinite(dia.tMax)
      ? `${Math.round(dia.tMin)}–${Math.round(dia.tMax)} °C`
      : "";

  return { emoji: emojiFinal, etiqueta, nivel, probabilidad, texto, temperaturas };
}

export function parsearPronostico(datos) {
  const diario = datos?.daily;
  if (!diario || !Array.isArray(diario.time)) return {};

  const dias = {};
  for (let i = 0; i < diario.time.length; i += 1) {
    const fecha = diario.time[i];
    if (typeof fecha !== "string") continue;

    dias[fecha] = {
      fecha,
      probabilidad: aNumero(diario.precipitation_probability_max?.[i]),
      codigo: aNumero(diario.weather_code?.[i]),
      tMax: aNumero(diario.temperature_2m_max?.[i]),
      tMin: aNumero(diario.temperature_2m_min?.[i]),
    };
  }
  return dias;
}

export function cacheVigente(guardadoEn, ahora = Date.now()) {
  return (
    Number.isFinite(guardadoEn) &&
    Number.isFinite(ahora) &&
    ahora >= guardadoEn &&
    ahora - guardadoEn < DURACION_CACHE_MS
  );
}

export function obtenerUbicacion() {
  return new Promise((resolve) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      resolve({ ...UBICACION_RESPALDO });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (posicion) =>
        resolve({
          latitud: posicion.coords.latitude,
          longitud: posicion.coords.longitude,
          nombre: "Tu ubicación",
          origen: "geolocalizacion",
        }),
      () => resolve({ ...UBICACION_RESPALDO }),
      { timeout: 8000, maximumAge: 10 * 60 * 1000 },
    );
  });
}

export async function obtenerClima({ forzarUbicacion = false } = {}) {
  if (!forzarUbicacion) {
    const cache = leerCache();
    if (cache) return { ...cache, desdeCache: true };
  }

  const ubicacion = await obtenerUbicacion();
  const dias = await consultarPronostico(ubicacion);
  const datos = { guardadoEn: Date.now(), ubicacion, dias };
  guardarCache(datos);
  return { ...datos, desdeCache: false };
}

async function consultarPronostico(ubicacion) {
  const url = new URL(URL_PRONOSTICO);
  url.searchParams.set("latitude", String(ubicacion.latitud));
  url.searchParams.set("longitude", String(ubicacion.longitud));
  url.searchParams.set(
    "daily",
    "precipitation_probability_max,weather_code,temperature_2m_max,temperature_2m_min",
  );
  url.searchParams.set("timezone", "auto");
  url.searchParams.set("forecast_days", "16");

  const respuesta = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (!respuesta.ok) throw new Error(`Open-Meteo respondió ${respuesta.status}`);

  return parsearPronostico(await respuesta.json());
}

function leerCache(ahora = Date.now()) {
  try {
    const crudo = localStorage.getItem(CLAVE_CLIMA);
    if (!crudo) return null;

    const datos = JSON.parse(crudo);
    if (!datos || !cacheVigente(datos.guardadoEn, ahora) || typeof datos.dias !== "object") {
      return null;
    }
    return datos;
  } catch {
    return null;
  }
}

function guardarCache(datos) {
  try {
    localStorage.setItem(CLAVE_CLIMA, JSON.stringify(datos));
  } catch {
    // Si el navegador bloquea localStorage, el clima simplemente se vuelve a consultar.
  }
}

function aNumero(valor) {
  return typeof valor === "number" && Number.isFinite(valor) ? valor : null;
}
