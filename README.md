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

La ficha incluye metadatos Open Graph/Twitter, datos estructurados de `RadioBroadcastService`, nombre, descripción, frecuencias y zona de emisión. Al reproducir, intenta leer `status-json.xsl` de Icecast para mostrar el título en antena, bitrate y oyentes, y actualiza la pantalla bloqueada mediante Media Session. Los metadatos en directo dependen de que el servidor publique ese endpoint y permita CORS; la reproducción de audio no depende de ello. La conexión puede tardar hasta 60 segundos antes de mostrar el error, para permitir streams con inicio lento.
