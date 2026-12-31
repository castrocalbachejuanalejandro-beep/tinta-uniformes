# Tinta · Uniformes

[Diseñar un uniforme](https://castrocalbachejuanalejandro-beep.github.io/tinta-uniformes/) · [Abrir el sitio principal](https://tinta-estudio-3d-k7m.alightbun2050.chatgpt.site/)

Esta es la versión pública para clientes. Puedes subir una prenda o describir tu idea, comparar tres propuestas del motor local, ver el mockup en 3D y registrar una lista de jugadores.

## Pedidos

Al pulsar **Enviar solicitud**, se envían el diseño elegido, los logos, la lista y el contacto al servidor de Tinta mediante HTTPS. GitHub Pages aloja los recursos estáticos. El servidor gestiona las solicitudes y reserva las descargas de producción y DeepSeek al administrador. Este repositorio contiene la interfaz de cliente, sin contraseñas, listas de clientes ni servicios privados.

## Desarrollo

Usa Node.js 22 o posterior. Ejecuta `npm install` y `npm run build` en la raíz y sirve la carpeta `docs` por HTTP. GitHub Pages publica esa carpeta desde `main`. El editor funciona en local. La recepción de solicitudes en producción se habilita únicamente desde los orígenes autorizados por el servidor.

La aplicación usa React, Three.js y Lucide. Consulta los avisos de licencias en [licencias](docs/licencias.txt), [recursos gráficos](docs/tinta-licencias.txt) y [fuentes](docs/tinta-recursos.txt).
