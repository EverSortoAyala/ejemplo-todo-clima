import { consultarPronosticoDia, obtenerClima, resumenClima } from "./clima.js";
import {
  etiquetaMes,
  formatearFechaISO,
  formatearFechaLarga,
  generarCeldasMes,
  parsearFechaISO,
} from "./utils.js";

const CLAVE_ALMACEN = "calendario.eventos.v1";
const hoy = new Date();
const hoyISO = formatearFechaISO(hoy);

const estado = {
  anio: hoy.getFullYear(),
  mes: hoy.getMonth(),
  seleccionada: hoyISO,
};

const clima = {
  estado: "cargando",
  dias: {},
  ubicacion: null,
  fechaDetalle: null,
  detalle: null,
  detalleEstado: "inactivo",
  solicitud: null,
};

let eventos = cargarEventos();
let modalEvento;
let modalArchivo;

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", iniciar);
} else {
  iniciar();
}

function iniciar() {
  modalEvento = new bootstrap.Modal(document.getElementById("modal-evento"));
  modalArchivo = new bootstrap.Modal(document.getElementById("modal-archivo"));

  document.getElementById("btn-anterior").addEventListener("click", () => cambiarMes(-1));
  document.getElementById("btn-siguiente").addEventListener("click", () => cambiarMes(1));
  document.getElementById("btn-hoy").addEventListener("click", irAHoy);
  document.getElementById("btn-nuevo").addEventListener("click", () => abrirModalEvento());
  document.getElementById("btn-nuevo-dia").addEventListener("click", () => abrirModalEvento());
  document.getElementById("btn-ver-archivo").addEventListener("click", () => {
    renderArchivados();
    modalArchivo.show();
  });

  document.getElementById("form-evento").addEventListener("submit", guardarDesdeFormulario);
  document.getElementById("completada").addEventListener("change", actualizarBotonArchivar);
  document.getElementById("btn-eliminar").addEventListener("click", eliminarDesdeModal);
  document.getElementById("btn-archivar").addEventListener("click", archivarDesdeModal);
  document.getElementById("fecha").addEventListener("input", () => {
    renderClimaEvento();
    consultarClimaDelDia(document.getElementById("fecha").value);
  });
  document
    .getElementById("btn-reintentar-clima")
    .addEventListener("click", () => cargarClima(true));

  render();
  cargarClima();
}

/* ------------------------------- Renderizado ------------------------------ */

function render() {
  renderCalendario();
  renderDia();
  renderResumen();
  renderArchivados();
}

function renderCalendario() {
  document.getElementById("etiqueta-mes").textContent = capitalizar(
    etiquetaMes(estado.anio, estado.mes),
  );

  const contenedor = document.getElementById("calendario");
  contenedor.replaceChildren();
  const celdas = generarCeldasMes(estado.anio, estado.mes);

  for (const celda of celdas) {
    const delDia = eventos
      .filter((evento) => evento.fecha === celda.fecha && !evento.archivada)
      .sort(compararEventos);

    const div = document.createElement("div");
    div.className = "celda-dia";
    div.dataset.fecha = celda.fecha;
    div.tabIndex = 0;
    div.setAttribute("role", "gridcell");
    div.setAttribute(
      "aria-label",
      `${formatearFechaLarga(celda.fecha)}, ${delDia.length} evento${delDia.length === 1 ? "" : "s"}`,
    );
    if (!celda.delMes) div.classList.add("fuera-mes");
    if (celda.fecha === estado.seleccionada) {
      div.classList.add("seleccionada");
      div.setAttribute("aria-selected", "true");
    } else {
      div.setAttribute("aria-selected", "false");
    }
    if (celda.fecha === hoyISO) div.classList.add("hoy");

    const cabecera = document.createElement("div");
    cabecera.className = "d-flex justify-content-between align-items-start gap-1";

    const numero = document.createElement("span");
    numero.className = "numero-dia";
    numero.textContent = String(celda.dia);
    cabecera.append(numero);

    const climaDelDia = clima.dias[celda.fecha];
    if (climaDelDia) {
      const resumen = resumenClima(climaDelDia);
      cabecera.append(crearBadgeClima(resumen));
      if (resumen.vientoNivel !== "bajo") cabecera.append(crearIconoViento(resumen));
    }

    div.append(cabecera);

    const lista = document.createElement("div");
    lista.className = "eventos-dia";
    for (const evento of delDia.slice(0, 3)) {
      lista.append(crearChipEvento(evento));
    }
    if (delDia.length > 3) {
      const mas = document.createElement("span");
      mas.className = "mas-eventos";
      mas.textContent = `+${delDia.length - 3} más`;
      lista.append(mas);
    }
    div.append(lista);

    div.addEventListener("click", () => irAFecha(celda.fecha));
    div.addEventListener("keydown", (evento) => {
      if (evento.key === "Enter" || evento.key === " ") {
        evento.preventDefault();
        irAFecha(celda.fecha);
      }
    });

    contenedor.append(div);
  }
}

function crearChipEvento(evento) {
  const chip = document.createElement("button");
  chip.type = "button";
  chip.className = "chip-evento";
  if (evento.completada) chip.classList.add("completada");
  chip.textContent = `${evento.hora ? `${evento.hora} · ` : ""}${evento.titulo}`;
  chip.title = evento.titulo;
  chip.addEventListener("click", (click) => {
    click.stopPropagation();
    abrirModalEvento(evento.id);
  });
  return chip;
}

function renderDia() {
  document.getElementById("titulo-dia").textContent = capitalizar(
    formatearFechaLarga(estado.seleccionada),
  );

  const delDia = eventos
    .filter((evento) => evento.fecha === estado.seleccionada && !evento.archivada)
    .sort(compararEventos);

  document.getElementById("resumen-dia").textContent =
    delDia.length === 1 ? "1 evento" : `${delDia.length} eventos`;

  renderClima();

  const lista = document.getElementById("lista-dia");
  lista.replaceChildren();

  if (delDia.length === 0) {
    const vacio = document.createElement("p");
    vacio.className = "text-secondary small mb-0";
    vacio.textContent = "Sin eventos. Crea uno para este día.";
    lista.append(vacio);
    return;
  }

  for (const evento of delDia) {
    lista.append(crearItemEvento(evento));
  }
}

function crearItemEvento(evento) {
  const item = document.createElement("div");
  item.className = "evento-item";
  if (evento.completada) item.classList.add("completada");

  const fila = document.createElement("div");
  fila.className = "d-flex align-items-start gap-2";

  const check = document.createElement("input");
  check.type = "checkbox";
  check.className = "form-check-input mt-1 flex-shrink-0";
  check.checked = evento.completada;
  check.setAttribute(
    "aria-label",
    `Marcar "${evento.titulo}" como ${evento.completada ? "pendiente" : "completada"}`,
  );
  check.addEventListener("change", () => {
    evento.completada = check.checked;
    if (!evento.completada) evento.archivada = false;
    guardarEventos();
    render();
    mostrarToast(
      evento.completada ? "Tarea marcada como completada" : "Tarea marcada como pendiente",
    );
  });

  const cuerpo = document.createElement("div");
  cuerpo.className = "flex-grow-1 min-w-0";

  const titulo = document.createElement("div");
  titulo.className = "titulo-evento fw-semibold small text-break";
  titulo.textContent = evento.titulo;
  cuerpo.append(titulo);

  const detalles = [];
  if (evento.hora) detalles.push(evento.hora);
  if (evento.descripcion) detalles.push(evento.descripcion);
  if (detalles.length > 0) {
    const meta = document.createElement("div");
    meta.className = "text-secondary small text-break";
    meta.textContent = detalles.join(" · ");
    cuerpo.append(meta);
  }

  if (evento.completada) {
    const insignia = document.createElement("span");
    insignia.className = "badge text-bg-success mt-1";
    insignia.textContent = "Completada";
    cuerpo.append(insignia);
  }

  const menu = document.createElement("div");
  menu.className = "dropdown flex-shrink-0";
  const boton = document.createElement("button");
  boton.type = "button";
  boton.className = "btn btn-light btn-sm btn-icono";
  boton.dataset.bsToggle = "dropdown";
  boton.setAttribute("aria-expanded", "false");
  boton.setAttribute("aria-label", `Acciones para "${evento.titulo}"`);
  boton.textContent = "⋯";

  const opciones = document.createElement("ul");
  opciones.className = "dropdown-menu dropdown-menu-end";
  opciones.append(
    crearOpcionMenu("Editar", () => abrirModalEvento(evento.id)),
    crearOpcionMenu(
      evento.completada ? "Marcar pendiente" : "Completar",
      () => {
        evento.completada = !evento.completada;
        if (!evento.completada) evento.archivada = false;
        guardarEventos();
        render();
      },
    ),
  );
  if (evento.completada) {
    opciones.append(crearOpcionMenu("Archivar", () => archivarEvento(evento.id)));
  }
  opciones.append(crearOpcionMenu("Eliminar", () => eliminarEvento(evento.id), true));

  menu.append(boton, opciones);
  fila.append(check, cuerpo, menu);
  item.append(fila);
  return item;
}

function crearOpcionMenu(texto, manejador, peligro = false) {
  const li = document.createElement("li");
  const boton = document.createElement("button");
  boton.type = "button";
  boton.className = "dropdown-item";
  if (peligro) boton.classList.add("text-danger");
  boton.textContent = texto;
  boton.addEventListener("click", manejador);
  li.append(boton);
  return li;
}

function renderResumen() {
  const activos = eventos.filter((evento) => !evento.archivada);
  const completados = activos.filter((evento) => evento.completada).length;
  const archivados = eventos.filter((evento) => evento.archivada).length;

  document.getElementById("stat-activos").textContent = String(activos.length);
  document.getElementById("stat-completados").textContent = String(completados);
  document.getElementById("stat-archivados").textContent = String(archivados);
  document.getElementById("contador-archivados").textContent = String(archivados);
}

function renderArchivados() {
  const archivados = eventos
    .filter((evento) => evento.archivada)
    .sort((a, b) => b.fecha.localeCompare(a.fecha) || compararEventos(a, b));

  const lista = document.getElementById("lista-archivados");
  lista.replaceChildren();
  document.getElementById("archivo-vacio").classList.toggle("d-none", archivados.length > 0);

  for (const evento of archivados) {
    const item = document.createElement("div");
    item.className = "border rounded p-2";

    const titulo = document.createElement("div");
    titulo.className = "fw-semibold small text-break";
    titulo.textContent = evento.titulo;

    const meta = document.createElement("div");
    meta.className = "text-secondary small text-break";
    meta.textContent = `${capitalizar(formatearFechaLarga(evento.fecha))}${
      evento.hora ? ` · ${evento.hora}` : ""
    }`;

    const acciones = document.createElement("div");
    acciones.className = "d-flex gap-2 mt-2";

    const restaurar = document.createElement("button");
    restaurar.type = "button";
    restaurar.className = "btn btn-outline-primary btn-sm";
    restaurar.textContent = "Restaurar";
    restaurar.addEventListener("click", () => restaurarEvento(evento.id));

    const eliminar = document.createElement("button");
    eliminar.type = "button";
    eliminar.className = "btn btn-outline-danger btn-sm";
    eliminar.textContent = "Eliminar";
    eliminar.addEventListener("click", () => eliminarEvento(evento.id));

    acciones.append(restaurar, eliminar);
    item.append(titulo, meta, acciones);
    lista.append(item);
  }
}

/* -------------------------------- Acciones -------------------------------- */

function cambiarMes(delta) {
  const nuevo = new Date(estado.anio, estado.mes + delta, 1);
  estado.anio = nuevo.getFullYear();
  estado.mes = nuevo.getMonth();
  estado.seleccionada = formatearFechaISO(nuevo);
  render();
}

function irAHoy() {
  irAFecha(hoyISO);
  render();
}

function irAFecha(fechaISO) {
  const fecha = parsearFechaISO(fechaISO);
  estado.anio = fecha.getFullYear();
  estado.mes = fecha.getMonth();
  estado.seleccionada = fechaISO;
  render();
  consultarClimaDelDia(fechaISO);
}

function abrirModalEvento(id = null) {
  const esEdicion = Boolean(id);
  document.getElementById("form-evento").reset();
  ocultarError();

  document.getElementById("evento-id").value = id ?? "";
  document.getElementById("modal-evento-titulo").textContent = esEdicion
    ? "Editar evento"
    : "Nuevo evento";
  document.getElementById("btn-eliminar").classList.toggle("d-none", !esEdicion);
  document.getElementById("btn-archivar").classList.toggle("d-none", !esEdicion);

  if (esEdicion) {
    const evento = eventos.find((item) => item.id === id);
    if (!evento) return;

    document.getElementById("titulo").value = evento.titulo;
    document.getElementById("fecha").value = evento.fecha;
    document.getElementById("hora").value = evento.hora;
    document.getElementById("descripcion").value = evento.descripcion;
    document.getElementById("completada").checked = evento.completada;
  } else {
    document.getElementById("fecha").value = estado.seleccionada;
  }

  actualizarBotonArchivar();
  renderClimaEvento();
  consultarClimaDelDia(document.getElementById("fecha").value);
  modalEvento.show();
}

function guardarDesdeFormulario(evento) {
  evento.preventDefault();
  ocultarError();

  const id = document.getElementById("evento-id").value;
  const titulo = document.getElementById("titulo").value.trim();
  const fecha = document.getElementById("fecha").value;
  const hora = document.getElementById("hora").value;
  const descripcion = document.getElementById("descripcion").value.trim();
  const completada = document.getElementById("completada").checked;

  if (!titulo) {
    mostrarError("Escribe un título para el evento.");
    return;
  }
  if (!esFechaValida(fecha)) {
    mostrarError("Selecciona una fecha válida.");
    return;
  }

  if (id) {
    const existente = eventos.find((item) => item.id === id);
    if (!existente) {
      mostrarError("El evento ya no existe.");
      return;
    }
    Object.assign(existente, { titulo, fecha, hora, descripcion, completada });
    if (!completada) existente.archivada = false;
  } else {
    eventos.push({
      id: nuevoId(),
      titulo,
      fecha,
      hora,
      descripcion,
      completada,
      archivada: false,
      creadoEn: new Date().toISOString(),
    });
  }

  guardarEventos();
  irAFecha(fecha);
  modalEvento.hide();
  render();
  mostrarToast(id ? "Evento actualizado" : "Evento creado");
}

function actualizarBotonArchivar() {
  const completada = document.getElementById("completada").checked;
  const boton = document.getElementById("btn-archivar");
  boton.disabled = !completada;
  boton.title = completada
    ? "Mover la tarea a las archivadas"
    : "Marca la tarea como completada para poder archivarla";
}

function archivarDesdeModal() {
  const id = document.getElementById("evento-id").value;
  if (!id) return;

  const evento = eventos.find((item) => item.id === id);
  if (!evento) return;

  const completada = document.getElementById("completada").checked;
  if (!completada) {
    mostrarError("Solo se pueden archivar tareas completadas.");
    return;
  }

  evento.completada = true;
  evento.archivada = true;
  guardarEventos();
  modalEvento.hide();
  render();
  mostrarToast("Tarea archivada");
}

function eliminarDesdeModal() {
  const id = document.getElementById("evento-id").value;
  if (!id) return;
  const evento = eventos.find((item) => item.id === id);
  if (!evento) return;
  if (!window.confirm(`¿Eliminar "${evento.titulo}"? Esta acción no se puede deshacer.`)) return;

  eventos = eventos.filter((item) => item.id !== id);
  guardarEventos();
  modalEvento.hide();
  render();
  mostrarToast("Evento eliminado");
}

function archivarEvento(id) {
  const evento = eventos.find((item) => item.id === id);
  if (!evento) return;
  if (!evento.completada) {
    mostrarToast("Marca la tarea como completada antes de archivarla.");
    return;
  }

  evento.archivada = true;
  guardarEventos();
  render();
  mostrarToast("Tarea archivada");
}

function restaurarEvento(id) {
  const evento = eventos.find((item) => item.id === id);
  if (!evento) return;

  evento.archivada = false;
  guardarEventos();
  render();
  mostrarToast("Tarea restaurada al calendario");
}

function eliminarEvento(id) {
  const evento = eventos.find((item) => item.id === id);
  if (!evento) return;
  if (!window.confirm(`¿Eliminar "${evento.titulo}"? Esta acción no se puede deshacer.`)) return;

  eventos = eventos.filter((item) => item.id !== id);
  guardarEventos();
  render();
  mostrarToast("Evento eliminado");
}

/* ---------------------------------- Clima --------------------------------- */

async function cargarClima(forzarUbicacion = false) {
  clima.estado = "cargando";
  renderClima();

  try {
    const datos = await obtenerClima({ forzarUbicacion });
    clima.dias = datos.dias ?? {};
    clima.ubicacion = datos.ubicacion ?? null;
    clima.estado = "listo";
  } catch {
    clima.estado = "error";
  }

  render();
  renderClimaEvento();
  consultarClimaDelDia(estado.seleccionada);
}

async function consultarClimaDelDia(fechaISO) {
  if (!fechaISO || !clima.ubicacion) return;

  if (!clima.dias[fechaISO]) {
    clima.fechaDetalle = fechaISO;
    clima.detalle = null;
    clima.detalleEstado = "sin-datos";
    renderClima();
    renderClimaEvento();
    return;
  }

  if (clima.fechaDetalle === fechaISO && clima.detalleEstado === "cargando") return;

  if (clima.solicitud) clima.solicitud.abort();

  const controlador = new AbortController();
  clima.solicitud = controlador;
  clima.fechaDetalle = fechaISO;
  clima.detalle = null;
  clima.detalleEstado = "cargando";
  renderClima();
  renderClimaEvento();

  try {
    const detalle = await consultarPronosticoDia(fechaISO, clima.ubicacion, {
      signal: controlador.signal,
    });
    if (clima.solicitud !== controlador) return;

    if (!detalle) {
      clima.detalleEstado = "sin-datos";
    } else {
      clima.detalle = detalle;
      clima.dias = { ...clima.dias, [fechaISO]: detalle };
      clima.detalleEstado = "listo";
    }
  } catch {
    if (clima.solicitud !== controlador) return;
    clima.detalleEstado = "error";
  } finally {
    if (clima.solicitud === controlador) clima.solicitud = null;
  }

  render();
  renderClimaEvento();
}

function obtenerDiaClima(fecha) {
  if (clima.fechaDetalle === fecha && clima.detalle) return clima.detalle;
  return clima.dias[fecha] ?? null;
}

function renderClima() {
  renderClimaDia();
  renderUbicacionClima();
}

function renderClimaDia() {
  const contenedor = document.getElementById("clima-dia");
  const fecha = estado.seleccionada;
  const dia = obtenerDiaClima(fecha);
  const actualizando = clima.fechaDetalle === fecha && clima.detalleEstado === "cargando";

  contenedor.className = "clima-dia small";
  contenedor.replaceChildren();

  if (!dia) {
    if (clima.estado === "cargando" || actualizando) {
      contenedor.classList.add("text-secondary");
      contenedor.textContent = "Consultando el clima…";
    } else if (clima.fechaDetalle === fecha && clima.detalleEstado === "sin-datos") {
      contenedor.classList.add("text-secondary");
      contenedor.textContent = "Sin pronóstico para esta fecha.";
    } else {
      contenedor.classList.add("d-none");
    }
    return;
  }

  const resumen = resumenClima(dia);
  contenedor.classList.add(`clima-dia-${resumen.nivel}`);

  const icono = document.createElement("i");
  icono.className = `bi ${resumen.icono} clima-icono`;
  icono.setAttribute("aria-hidden", "true");

  const texto = document.createElement("span");
  texto.className = "fw-semibold";
  texto.textContent = resumen.texto;

  contenedor.append(icono, texto);

  if (resumen.temperaturas) {
    const temperaturas = document.createElement("span");
    temperaturas.className = "text-secondary";
    temperaturas.textContent = resumen.temperaturas;
    contenedor.append(temperaturas);
  }

  const viento = crearDetalleViento(resumen);
  if (viento) contenedor.append(viento);

  if (actualizando) {
    const estadoCarga = document.createElement("span");
    estadoCarga.className = "text-secondary";
    estadoCarga.textContent = "· actualizando…";
    contenedor.append(estadoCarga);
  }
}

function renderUbicacionClima() {
  const texto = document.getElementById("clima-ubicacion");
  const boton = document.getElementById("btn-reintentar-clima");

  if (clima.estado === "cargando") {
    texto.textContent = "Ubicación: consultando…";
    boton.classList.add("d-none");
    return;
  }

  if (clima.estado === "error") {
    texto.textContent = "Clima no disponible.";
    boton.classList.remove("d-none");
    return;
  }

  if (!clima.ubicacion) {
    texto.textContent = "Clima no disponible.";
    boton.classList.add("d-none");
    return;
  }

  texto.textContent = `Ubicación: ${clima.ubicacion.nombre}`;
  boton.classList.toggle("d-none", clima.ubicacion.origen !== "respaldo");
}

function crearBadgeClima(resumen) {
  const badge = document.createElement("span");
  badge.className = `clima-badge clima-${resumen.nivel}`;

  const icono = document.createElement("i");
  icono.className = `bi ${resumen.icono}`;
  icono.setAttribute("aria-hidden", "true");
  badge.append(icono);

  if (resumen.nivel !== "baja" && resumen.probabilidad !== null) {
    const porcentaje = document.createElement("span");
    porcentaje.textContent = `${resumen.probabilidad}%`;
    badge.append(porcentaje);
  }

  badge.title = [resumen.texto, resumen.temperaturas, resumen.textoViento]
    .filter(Boolean)
    .join(" · ");
  badge.setAttribute("aria-label", badge.title);
  return badge;
}

function crearIconoViento(resumen) {
  const icono = document.createElement("i");
  icono.className = `bi bi-wind clima-viento-icono viento-${resumen.vientoNivel}`;
  icono.title = resumen.textoViento;
  icono.setAttribute("role", "img");
  icono.setAttribute("aria-label", resumen.textoViento);
  return icono;
}

function crearDetalleViento(resumen) {
  if (resumen.viento === null) return null;

  const detalle = document.createElement("span");
  detalle.className = `clima-viento viento-${resumen.vientoNivel}`;

  const icono = document.createElement("i");
  icono.className = "bi bi-wind";
  icono.setAttribute("aria-hidden", "true");

  detalle.append(icono, document.createTextNode(` ${resumen.textoViento}`));
  return detalle;
}

function renderClimaEvento() {
  const contenedor = document.getElementById("clima-evento");
  const fecha = document.getElementById("fecha").value;
  const dia = obtenerDiaClima(fecha);
  const actualizando = clima.fechaDetalle === fecha && clima.detalleEstado === "cargando";

  contenedor.className = "clima-evento mb-3";
  contenedor.replaceChildren();

  if (!dia) {
    contenedor.classList.add("text-secondary");
    if (clima.estado === "cargando" || actualizando) {
      contenedor.textContent = "Consultando el clima…";
    } else if (!fecha) {
      contenedor.textContent = "Selecciona una fecha para ver el clima.";
    } else {
      contenedor.textContent = "Sin pronóstico para esta fecha.";
    }
    return;
  }

  const resumen = resumenClima(dia);
  contenedor.classList.add(`clima-evento-${resumen.nivel}`);

  const icono = document.createElement("i");
  icono.className = `bi ${resumen.icono} clima-icono-evento`;
  icono.setAttribute("aria-hidden", "true");

  const info = document.createElement("div");
  info.className = "flex-grow-1";

  const principal = document.createElement("div");
  principal.className = "fw-semibold";
  principal.textContent = resumen.texto;
  info.append(principal);

  const detalles = [];
  if (resumen.temperaturas) detalles.push(resumen.temperaturas);
  if (resumen.textoViento) detalles.push(resumen.textoViento);
  if (actualizando) detalles.push("actualizando…");

  if (detalles.length > 0) {
    const detalle = document.createElement("div");
    detalle.className = "text-secondary";
    detalle.textContent = detalles.join(" · ");
    info.append(detalle);
  }

  contenedor.append(icono, info);
}

/* --------------------------------- Utilidades ------------------------------ */

function cargarEventos() {
  try {
    const crudo = localStorage.getItem(CLAVE_ALMACEN);
    if (!crudo) return [];

    const datos = JSON.parse(crudo);
    if (!Array.isArray(datos)) return [];

    return datos
      .filter(
        (evento) =>
          evento &&
          typeof evento.id === "string" &&
          typeof evento.titulo === "string" &&
          esFechaValida(evento.fecha),
      )
      .map((evento) => ({
        id: evento.id,
        titulo: evento.titulo,
        fecha: evento.fecha,
        hora: typeof evento.hora === "string" ? evento.hora : "",
        descripcion: typeof evento.descripcion === "string" ? evento.descripcion : "",
        completada: Boolean(evento.completada),
        archivada: Boolean(evento.archivada),
        creadoEn: typeof evento.creadoEn === "string" ? evento.creadoEn : new Date().toISOString(),
      }));
  } catch {
    return [];
  }
}

function guardarEventos() {
  try {
    localStorage.setItem(CLAVE_ALMACEN, JSON.stringify(eventos));
  } catch {
    mostrarToast("No se pudieron guardar los cambios en el navegador.");
  }
}

function mostrarError(mensaje) {
  const alerta = document.getElementById("error-evento");
  alerta.textContent = mensaje;
  alerta.classList.remove("d-none");
}

function ocultarError() {
  const alerta = document.getElementById("error-evento");
  alerta.textContent = "";
  alerta.classList.add("d-none");
}

function mostrarToast(mensaje) {
  const contenedor = document.getElementById("toasts");
  const toast = document.createElement("div");
  toast.className = "toast align-items-center border-0 text-bg-dark";
  toast.setAttribute("role", "status");
  toast.setAttribute("aria-live", "polite");
  toast.setAttribute("aria-atomic", "true");
  toast.innerHTML =
    '<div class="d-flex"><div class="toast-body"></div><button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Cerrar"></button></div>';
  toast.querySelector(".toast-body").textContent = mensaje;
  contenedor.append(toast);
  toast.addEventListener("hidden.bs.toast", () => toast.remove());
  new bootstrap.Toast(toast, { delay: 2500 }).show();
}

function compararEventos(a, b) {
  const horaA = a.hora || "";
  const horaB = b.hora || "";
  if (horaA !== horaB) return horaA.localeCompare(horaB);
  return a.titulo.localeCompare(b.titulo, "es");
}

function esFechaValida(texto) {
  if (typeof texto !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(texto)) return false;
  const [anio, mes, dia] = texto.split("-").map(Number);
  const fecha = new Date(anio, mes - 1, dia);
  return (
    fecha.getFullYear() === anio && fecha.getMonth() === mes - 1 && fecha.getDate() === dia
  );
}

function nuevoId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function capitalizar(texto) {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}
