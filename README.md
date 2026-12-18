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

El stream está configurado en `index.html` como `http://streaming.antxetamedia.eus:8000/antxeta1`. Algunos navegadores pueden bloquear un stream HTTP desde una página HTTPS como contenido mixto; para máxima compatibilidad, configura la emisora para emitir también por HTTPS o publica un proxy HTTPS autorizado por la emisora.
