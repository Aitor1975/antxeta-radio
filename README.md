# Antxeta Irratia

PWA sencilla para escuchar la emisión de Antxeta Irratia en el móvil.

## Probar en local

Sirve esta carpeta con cualquier servidor web estático, por ejemplo:

```sh
python3 -m http.server 8080
```

Abre `http://localhost:8080` en el navegador. El botón inicia el audio después de la interacción del usuario.

## Publicar e instalar

Publica los archivos en un hosting con HTTPS. HTTPS es necesario para la instalación PWA y para el service worker. En iPhone, abre la web en Safari y usa **Compartir → Añadir a pantalla de inicio**. En Android, usa **Instalar app** si aparece o el menú del navegador.

El stream está configurado en `index.html` como `http://streaming.antxetamedia.eus:8000/antxeta1`. Como GitHub Pages sirve la app por HTTPS, algunos navegadores bloquean el audio HTTP dentro de la página como contenido mixto. Si ocurre, la app ofrece un enlace para abrir la señal directamente en otra pestaña. Para que el audio integrado funcione, Antxeta debe ofrecer una URL HTTPS o autorizar un proxy HTTPS propio; GitHub Pages no puede convertir por sí solo un stream HTTP en HTTPS.
