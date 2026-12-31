# NIVEL 2027

Experiencia interactiva breve de Año Nuevo, con un pequeño escenario arquitectónico 3D.

## Ejecutar localmente

Este proyecto utiliza módulos JavaScript y Three.js desde CDN, por lo que necesita conexión a internet para cargar la biblioteca y las fuentes.

1. Descomprime la carpeta.
2. Abre la carpeta `LEVEL-2027` en Visual Studio Code.
3. Ejecuta `index.html` con una extensión de servidor local (por ejemplo, Live Server).
4. Abre la dirección local que te indique la extensión.

No abras `index.html` directamente con doble clic: los módulos ES necesitan servirse desde un servidor local.

## Personalizar el mensaje

- `js/messages.js`: cambia los tres deseos que se descubren durante el recorrido. Los mensajes están redactados usando el trato de usted.
- `index.html`: cambia `[Tu nombre]` por tu firma.
- `css/main.css`: colores, tipografías, tamaños y composición.
- `js/world.js`: geometría, posiciones e iluminación del escenario.

## Controles

- Computadora: arrastra con el ratón para girar la vista y haz clic en los puntos dorados.
- Celular: arrastra con el dedo para girar y toca los puntos dorados.

## Nota de alcance

La primera versión utiliza una cámara orbital isométrica, sin avatar ni desplazamiento de personaje. La escena se construye con geometría 3D programática para mantenerla ligera y editable.

## Ajustes de la segunda revisión

- Los puntos dorados tienen un área táctil/clicable más amplia.
- Se ignoran los arrastres de cámara para evitar que se abran mensajes al girar el escenario.
- Se añadió un cielo estrellado discreto para dar profundidad sin competir con la arquitectura.
