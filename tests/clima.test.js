import { describe, expect, test } from "bun:test";
import {
  cacheVigente,
  descripcionCodigo,
  iconoClima,
  nivelLluvia,
  nivelViento,
  parsearPronostico,
  resumenClima,
  tipoClima,
} from "../public/clima.js";

describe("nivelLluvia", () => {
  test("clasifica según los umbrales de 60% y 30%", () => {
    expect(nivelLluvia(80)).toBe("alta");
    expect(nivelLluvia(60)).toBe("alta");
    expect(nivelLluvia(59)).toBe("media");
    expect(nivelLluvia(30)).toBe("media");
    expect(nivelLluvia(29)).toBe("baja");
    expect(nivelLluvia(null)).toBe("baja");
  });
});

describe("nivelViento", () => {
  test("clasifica según 30 y 50 km/h", () => {
    expect(nivelViento(60)).toBe("fuerte");
    expect(nivelViento(50)).toBe("fuerte");
    expect(nivelViento(49)).toBe("moderado");
    expect(nivelViento(30)).toBe("moderado");
    expect(nivelViento(29)).toBe("bajo");
    expect(nivelViento(null)).toBe("bajo");
  });
});

describe("descripcionCodigo", () => {
  test("traduce los códigos de Open-Meteo", () => {
    expect(descripcionCodigo(0).emoji).toBe("☀️");
    expect(descripcionCodigo(61).etiqueta).toBe("Lluvia");
    expect(descripcionCodigo(95).etiqueta).toBe("Tormenta");
    expect(descripcionCodigo(999).etiqueta).toBe("Sin datos");
  });
});

describe("tipoClima", () => {
  test("clasifica el estado del cielo", () => {
    expect(tipoClima(0)).toBe("sol");
    expect(tipoClima(2)).toBe("parcial");
    expect(tipoClima(3)).toBe("nublado");
    expect(tipoClima(61)).toBe("lluvia");
    expect(tipoClima(95)).toBe("tormenta");
  });

  test("prioriza tormenta y fuerza lluvia cuando la probabilidad es alta", () => {
    expect(tipoClima(95, "alta")).toBe("tormenta");
    expect(tipoClima(0, "alta")).toBe("lluvia");
  });
});

describe("iconoClima", () => {
  test("devuelve el icono de Bootstrap adecuado", () => {
    expect(iconoClima("sol")).toBe("bi-sun");
    expect(iconoClima("nublado")).toBe("bi-cloud");
    expect(iconoClima("lluvia", "media")).toBe("bi-cloud-rain");
    expect(iconoClima("lluvia", "alta")).toBe("bi-cloud-rain-heavy");
    expect(iconoClima("tormenta")).toBe("bi-cloud-lightning-rain");
    expect(iconoClima("nieve")).toBe("bi-cloud-snow");
  });
});

describe("resumenClima", () => {
  test("marca lluvia alta e incluye viento y temperaturas", () => {
    const resumen = resumenClima({
      probabilidad: 80,
      codigo: 0,
      tMin: 21.4,
      tMax: 30.6,
      vientoMax: 35.2,
      rachasMax: 50.4,
    });

    expect(resumen.nivel).toBe("alta");
    expect(resumen.icono).toBe("bi-cloud-rain-heavy");
    expect(resumen.texto).toContain("80%");
    expect(resumen.temperaturas).toBe("21–31 °C");
    expect(resumen.vientoNivel).toBe("moderado");
    expect(resumen.textoViento).toBe("Viento 35 km/h · rachas 50 km/h");
  });

  test("usa el estado del cielo cuando la lluvia es baja", () => {
    const resumen = resumenClima({ probabilidad: 5, codigo: 0, tMin: null, tMax: null });

    expect(resumen.nivel).toBe("baja");
    expect(resumen.icono).toBe("bi-sun");
    expect(resumen.texto).toBe("Despejado · 5% de lluvia");
    expect(resumen.temperaturas).toBe("");
    expect(resumen.vientoNivel).toBe("bajo");
    expect(resumen.textoViento).toBe("");
  });
});

describe("parsearPronostico", () => {
  test("convierte la respuesta diaria en un mapa por fecha", () => {
    const dias = parsearPronostico({
      daily: {
        time: ["2026-12-01", "2026-12-02"],
        precipitation_probability_max: [75, null],
        weather_code: [61, 0],
        wind_speed_10m_max: [35.2, 12.4],
        wind_gusts_10m_max: [50.1, 18],
        temperature_2m_max: [30.2, 31.8],
        temperature_2m_min: [21.4, 22.1],
      },
    });

    expect(Object.keys(dias)).toHaveLength(2);
    expect(dias["2026-12-01"].probabilidad).toBe(75);
    expect(dias["2026-12-01"].codigo).toBe(61);
    expect(dias["2026-12-01"].vientoMax).toBe(35.2);
    expect(dias["2026-12-01"].rachasMax).toBe(50.1);
    expect(dias["2026-12-02"].probabilidad).toBeNull();
  });

  test("devuelve un objeto vacío si falta la data diaria", () => {
    expect(parsearPronostico({})).toEqual({});
  });
});

describe("cacheVigente", () => {
  test("vence a los 30 minutos", () => {
    const guardado = 1_000_000;
    expect(cacheVigente(guardado, guardado + 29 * 60 * 1000)).toBe(true);
    expect(cacheVigente(guardado, guardado + 31 * 60 * 1000)).toBe(false);
    expect(cacheVigente(undefined, guardado)).toBe(false);
  });
});
