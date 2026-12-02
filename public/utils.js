export const DIAS_SEMANA = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

export function formatearFechaISO(fecha) {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, "0");
  const dia = String(fecha.getDate()).padStart(2, "0");
  return `${anio}-${mes}-${dia}`;
}

export function parsearFechaISO(texto) {
  const [anio, mes, dia] = texto.split("-").map(Number);
  return new Date(anio, mes - 1, dia);
}

// Devuelve siempre 42 celdas (6 semanas), empezando en lunes.
export function generarCeldasMes(anio, mes) {
  const primero = new Date(anio, mes, 1);
  const desplazamiento = (primero.getDay() + 6) % 7;
  const inicio = new Date(anio, mes, 1 - desplazamiento);
  const celdas = [];

  for (let i = 0; i < 42; i += 1) {
    const fecha = new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate() + i);
    celdas.push({
      fecha: formatearFechaISO(fecha),
      dia: fecha.getDate(),
      delMes: fecha.getMonth() === mes && fecha.getFullYear() === anio,
    });
  }

  return celdas;
}

export function formatearFechaLarga(textoISO) {
  return parsearFechaISO(textoISO).toLocaleDateString("es-ES", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function etiquetaMes(anio, mes) {
  return new Date(anio, mes, 1).toLocaleDateString("es-ES", {
    month: "long",
    year: "numeric",
  });
}
