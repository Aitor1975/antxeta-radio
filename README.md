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

La URL `https://streaming.antxetamedia.eus:8443/antxeta1.m3u` es una lista de reproducción M3U, no el audio MPEG que espera el elemento `<audio>`. El reproductor usa el mountpoint de audio `https://streaming.antxetamedia.eus:8443/antxeta1`; el enlace de error conserva la lista M3U como alternativa. Si el mountpoint de audio no responde, hay que pedir a Antxeta la URL directa de audio compatible (MP3/AAC) y confirmar que su certificado HTTPS es válido.
