export const UMBRAL_LLUVIA_ALTA = 60;
export const UMBRAL_LLUVIA_MEDIA = 30;
export const UMBRAL_VIENTO_MEDIO = 30;
export const UMBRAL_VIENTO_FUERTE = 50;
export const DURACION_CACHE_MS = 30 * 60 * 1000;

export const UBICACION_RESPALDO = {
  latitud: 13.6929,
  longitud: -89.2182,
  nombre: "San Salvador",
  origen: "respaldo",
};

const CLAVE_CLIMA = "calendario.clima.v1";
const URL_PRONOSTICO = "https://api.open-meteo.com/v1/forecast";
const CAMPOS_DIARIOS = [
  "precipitation_probability_max",
  "weather_code",
  "wind_speed_10m_max",
  "wind_gusts_10m_max",
  "temperature_2m_max",
  "temperature_2m_min",
].join(",");

export function nivelLluvia(probabilidad) {
  if (typeof probabilidad !== "number" || !Number.isFinite(probabilidad)) return "baja";
  if (probabilidad >= UMBRAL_LLUVIA_ALTA) return "alta";
  if (probabilidad >= UMBRAL_LLUVIA_MEDIA) return "media";
  return "baja";
}

export function nivelViento(velocidad) {
  if (typeof velocidad !== "number" || !Number.isFinite(velocidad)) return "bajo";
  if (velocidad >= UMBRAL_VIENTO_FUERTE) return "fuerte";
  if (velocidad >= UMBRAL_VIENTO_MEDIO) return "moderado";
  return "bajo";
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

export function tipoClima(codigo, nivelDeLluvia = "baja") {
  if (codigo >= 95) return "tormenta";
  if (nivelDeLluvia === "alta") return "lluvia";
  if (codigo === 0 || codigo === 1) return "sol";
  if (codigo === 2) return "parcial";
  if (codigo === 3) return "nublado";
  if (codigo === 45 || codigo === 48) return "niebla";
  if (codigo >= 51 && codigo <= 57) return "llovizna";
  if (codigo >= 61 && codigo <= 67) return "lluvia";
  if (codigo >= 71 && codigo <= 77) return "nieve";
  if (codigo >= 80 && codigo <= 82) return "lluvia";
  if (codigo === 85 || codigo === 86) return "nieve";
  return "nublado";
}

export function iconoClima(tipo, nivelDeLluvia = "baja") {
  if (tipo === "sol") return "bi-sun";
  if (tipo === "parcial") return "bi-cloud-sun";
  if (tipo === "nublado") return "bi-cloud";
  if (tipo === "niebla") return "bi-cloud-fog2";
  if (tipo === "llovizna") return "bi-cloud-drizzle";
  if (tipo === "lluvia") {
    return nivelDeLluvia === "alta" ? "bi-cloud-rain-heavy" : "bi-cloud-rain";
  }
  if (tipo === "tormenta") return "bi-cloud-lightning-rain";
  if (tipo === "nieve") return "bi-cloud-snow";
  return "bi-cloud";
}

export function resumenClima(dia) {
  const descripcion = descripcionCodigo(dia.codigo);
  const probabilidad = Number.isFinite(dia.probabilidad) ? dia.probabilidad : null;
  const nivel = nivelLluvia(probabilidad);
  const tipo = tipoClima(dia.codigo, nivel);
  const icono = iconoClima(tipo, nivel);

  let texto;
  if (nivel === "alta") {
    texto = `Lluvia muy probable (${probabilidad}%)`;
  } else if (nivel === "media") {
    texto = `Posible lluvia (${probabilidad}%)`;
  } else if (probabilidad !== null) {
    texto = `${descripcion.etiqueta} · ${probabilidad}% de lluvia`;
  } else {
    texto = descripcion.etiqueta;
  }

  const temperaturas =
    Number.isFinite(dia.tMin) && Number.isFinite(dia.tMax)
      ? `${Math.round(dia.tMin)}–${Math.round(dia.tMax)} °C`
      : "";

  const viento = Number.isFinite(dia.vientoMax) ? dia.vientoMax : null;
  const rachas = Number.isFinite(dia.rachasMax) ? dia.rachasMax : null;
  const vientoNivel = nivelViento(viento);
  let textoViento = "";
  if (viento !== null) {
    textoViento = `Viento ${Math.round(viento)} km/h`;
    if (rachas !== null && rachas > viento) {
      textoViento += ` · rachas ${Math.round(rachas)} km/h`;
    }
  }

  return {
    etiqueta: descripcion.etiqueta,
    tipo,
    icono,
    nivel,
    probabilidad,
    texto,
    temperaturas,
    viento,
    rachas,
    vientoNivel,
    textoViento,
  };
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
      vientoMax: aNumero(diario.wind_speed_10m_max?.[i]),
      rachasMax: aNumero(diario.wind_gusts_10m_max?.[i]),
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

export async function consultarPronosticoDia(fecha, ubicacion, { signal } = {}) {
  const url = crearUrlPronostico(ubicacion);
  url.searchParams.set("start_date", fecha);
  url.searchParams.set("end_date", fecha);

  const respuesta = await fetch(url, { signal: crearSenal(signal) });
  if (!respuesta.ok) throw new Error(`Open-Meteo respondió ${respuesta.status}`);

  const dias = parsearPronostico(await respuesta.json());
  return dias[fecha] ?? null;
}

async function consultarPronostico(ubicacion) {
  const url = crearUrlPronostico(ubicacion);
  url.searchParams.set("forecast_days", "16");

  const respuesta = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (!respuesta.ok) throw new Error(`Open-Meteo respondió ${respuesta.status}`);

  return parsearPronostico(await respuesta.json());
}

function crearUrlPronostico(ubicacion) {
  const url = new URL(URL_PRONOSTICO);
  url.searchParams.set("latitude", String(ubicacion.latitud));
  url.searchParams.set("longitude", String(ubicacion.longitud));
  url.searchParams.set("daily", CAMPOS_DIARIOS);
  url.searchParams.set("timezone", "auto");
  return url;
}

function crearSenal(signal) {
  const tiempoAgotado = AbortSignal.timeout(10000);
  return signal ? AbortSignal.any([signal, tiempoAgotado]) : tiempoAgotado;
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
