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

La app enlaza con la web oficial de Antxeta Media. También es posible integrar publicaciones recientes de un canal público de Telegram. Hace falta conocer el enlace o nombre `@canal`; para una integración fiable en GitHub Pages normalmente se necesita un pequeño proxy/función serverless que consulte Telegram sin exponer tokens y evite restricciones CORS. El widget oficial puede incrustar publicaciones concretas, pero no ofrece por sí solo un listado dinámico y personalizable del canal.

La app muestra hasta cinco publicaciones recientes de `@antxetairratia` a través del feed RSS público de RSSHub. Esta integración no necesita credenciales de Telegram, pero depende de la disponibilidad del servicio RSS y de que permita CORS; si falla, la app informa al oyente y deja accesible el canal oficial directamente. Para máxima fiabilidad, se puede sustituir el relay público por una función propia.

La sección **Orain Antxeta Irratian** usa la parrilla 2026–2027 proporcionada por la emisora (incluido IP = Ipar Orratza) y calcula el programa según `Europe/Madrid`; las horas sin programa en el documento no se rellenan con datos inventados. La agenda Bidasoa intenta leer Irun, Hondarribia y Hendaye mediante el lector público de páginas de Jina, y solo presenta enlaces alojados en los dominios oficiales municipales. Es una integración de mejor esfuerzo: si el lector o una web municipal no responde o bloquea la lectura, se mantiene el enlace directo a la agenda oficial. Para disponibilidad garantizada conviene sustituir el lector público por un proxy controlado por Antxeta.
