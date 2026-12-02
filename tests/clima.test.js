import { describe, expect, test } from "bun:test";
import {
  cacheVigente,
  descripcionCodigo,
  nivelLluvia,
  parsearPronostico,
  resumenClima,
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

describe("descripcionCodigo", () => {
  test("traduce los códigos de Open-Meteo", () => {
    expect(descripcionCodigo(0).emoji).toBe("☀️");
    expect(descripcionCodigo(61).etiqueta).toBe("Lluvia");
    expect(descripcionCodigo(95).etiqueta).toBe("Tormenta");
    expect(descripcionCodigo(999).etiqueta).toBe("Sin datos");
  });
});

describe("resumenClima", () => {
  test("marca lluvia alta y arma el texto con la probabilidad", () => {
    const resumen = resumenClima({
      probabilidad: 80,
      codigo: 0,
      tMin: 21.4,
      tMax: 30.6,
    });

    expect(resumen.nivel).toBe("alta");
    expect(resumen.emoji).toBe("🌧️");
    expect(resumen.texto).toContain("80%");
    expect(resumen.temperaturas).toBe("21–31 °C");
  });

  test("usa el estado del cielo cuando la lluvia es baja", () => {
    const resumen = resumenClima({ probabilidad: 5, codigo: 0, tMin: null, tMax: null });

    expect(resumen.nivel).toBe("baja");
    expect(resumen.emoji).toBe("☀️");
    expect(resumen.texto).toBe("Despejado · 5% de lluvia");
    expect(resumen.temperaturas).toBe("");
  });
});

describe("parsearPronostico", () => {
  test("convierte la respuesta diaria en un mapa por fecha", () => {
    const dias = parsearPronostico({
      daily: {
        time: ["2026-12-01", "2026-12-02"],
        precipitation_probability_max: [75, null],
        weather_code: [61, 0],
        temperature_2m_max: [30.2, 31.8],
        temperature_2m_min: [21.4, 22.1],
      },
    });

    expect(Object.keys(dias)).toHaveLength(2);
    expect(dias["2026-12-01"].probabilidad).toBe(75);
    expect(dias["2026-12-01"].codigo).toBe(61);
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
