import { describe, expect, test } from "bun:test";
import { formatearFechaISO, generarCeldasMes, parsearFechaISO } from "../public/utils.js";

describe("formatearFechaISO", () => {
  test("rellena mes y día con ceros", () => {
    expect(formatearFechaISO(new Date(2026, 0, 5))).toBe("2026-01-05");
  });
});

describe("parsearFechaISO", () => {
  test("interpreta la fecha en horario local", () => {
    const fecha = parsearFechaISO("2026-12-01");
    expect(fecha.getFullYear()).toBe(2026);
    expect(fecha.getMonth()).toBe(11);
    expect(fecha.getDate()).toBe(1);
  });
});

describe("generarCeldasMes", () => {
  test("genera 42 celdas empezando en lunes", () => {
    const celdas = generarCeldasMes(2026, 11);

    expect(celdas).toHaveLength(42);
    expect(celdas[0].fecha).toBe("2026-11-30");
    expect(celdas[0].delMes).toBe(false);
    expect(celdas[1].fecha).toBe("2026-12-01");
    expect(celdas[1].delMes).toBe(true);
  });

  test("incluye el 29 de febrero en un año bisiesto", () => {
    const celdas = generarCeldasMes(2024, 1);
    expect(celdas.some((celda) => celda.fecha === "2024-02-29")).toBe(true);
  });
});
