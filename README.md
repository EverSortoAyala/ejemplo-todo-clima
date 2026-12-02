Vamos a crear un calendario. Quiero que me permita crear eventos dentro de este calendario. Tengo que poder editar, crear, eliminar y archivar las tareas que ya están completadas. 

Tecnologias a utilizar
JavaScript 
Boostrap 
CSS 
html

contacto 
everalfredo.sorto@unab.edu.sv

## Funcionalidades

- Calendario mensual para crear, editar, eliminar y archivar eventos.
- Marcado de tareas completadas y panel de tareas archivadas.
- Pronóstico por día con Open-Meteo y geolocalización del navegador; al
  seleccionar un día se consulta su clima automáticamente.
- Iconos de soleado, nublado, lluvia, tormenta y viento (Bootstrap Icons), con
  un indicador rojo cuando la probabilidad de lluvia es de 60% o más.
- Los eventos y la caché del clima se guardan en `localStorage`.

## Cómo ejecutar

Requiere [Bun](https://bun.sh).

```bash
bun install
bun run dev
```

Abrir http://localhost:3000. Para ejecutar las pruebas: `bun test`.
