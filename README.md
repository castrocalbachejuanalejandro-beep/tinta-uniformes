# Tinta · Uniformes

[Diseñar un uniforme](https://castrocalbachejuanalejandro-beep.github.io/tinta-uniformes/) · [Abrir el sitio principal](https://tinta-estudio-3d-k7m.alightbun2050.chatgpt.site/)

Esta es la versión pública para clientes. Puedes subir una prenda o describir tu idea, comparar tres propuestas del motor local, ver el mockup en 3D y registrar una lista de jugadores.

## Importar imágenes con varias vistas

En **Sí, subir mi diseño** elige **Importar uniforme**. Puedes cargar una imagen con varias vistas o archivos individuales del frente y la espalda de cada prenda. El escáner local permite corregir los marcos, intercambiar las caras y revisar los paneles de 65 × 80 cm. También reconoce láminas con dos artes verticales y una manga horizontal sobre fondo blanco.

Las zonas fuera de la silueta se completan aprovechando el borde del tejido y sus tramas. Cuando falta una cara, la continuación de fondo es una propuesta opcional. El escáner no puede reconstruir con certeza el contenido oculto de una fotografía. Revisa las letras, los logos y las costuras antes de confirmar.

## Pedidos

Al pulsar **Enviar solicitud**, se envían el diseño elegido, los logos, la lista y el contacto al servidor de Tinta mediante HTTPS. GitHub Pages aloja los recursos estáticos. El servidor gestiona las solicitudes y reserva las descargas de producción y DeepSeek al administrador. Este repositorio contiene la interfaz de cliente, sin contraseñas, listas de clientes ni servicios privados.

## Desarrollo

Usa Node.js 22 o posterior. Ejecuta `npm install` y `npm run build` en la raíz y sirve la carpeta `docs` por HTTP. GitHub Pages publica esa carpeta desde `main`. El editor funciona en local. La recepción de solicitudes en producción se habilita únicamente desde los orígenes autorizados por el servidor.

La aplicación usa React, Three.js y Lucide. Consulta los avisos de licencias en [licencias](docs/licencias.txt), [recursos gráficos](docs/tinta-licencias.txt) y [fuentes](docs/tinta-recursos.txt).
