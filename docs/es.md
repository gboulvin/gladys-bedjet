# BedJet

Climatización de cama BedJet: calor, frío, ventilador y programas

## Instalación

En Gladys, abra **Integraciones**, luego la tienda de integraciones externas, busque **BedJet** y pulse **Instalar**. Espere a que arranque el contenedor.

## Configuración

Cierre la app BedJet (el aparato admite una sola conexión Bluetooth a la vez) y abra la pestaña **Configuración**:

- **Dirección Bluetooth** de su BedJet (p. ej. `AA:BB:CC:DD:EE:FF`): el aparato aparece al indicarla;
- **Intervalo de actualización** en segundos (mínimo un minuto).

## Dispositivos

El dispositivo **BedJet** ofrece: encendido, modo (frío, calor, seco), temperatura objetivo (19–43 °C), ventilador (5–100 %), temperatura del aire y tiempo restante. Turbo y calor prolongado están disponibles desde las escenas y el widget.

## Escenas y paneles

- **Disparadores**: _Modo del BedJet cambiado_ (solo para cambios hechos fuera de Gladys: mando, botón, app) y _BedJet inaccesible_.
- **Acciones**: _Ajustar el modo del BedJet_ (temperatura, ventilador y duración opcionales), _Lanzar una memoria del BedJet_ (M1 a M3) y _Leer el BedJet_.
- **Widget** _BedJet_: temperatura del aire y objetivo, modo actual, botones calor / frío / turbo / apagado.

## Límites

El control es local, por Bluetooth, sin nube. El contenedor de Gladys debe alcanzar un adaptador Bluetooth: sin él, la integración indica que el BedJet es inaccesible. Los comandos Bluetooth siguen el protocolo BedJet y aún deben validarse con un aparato real.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad de Gladys](https://community.gladysassistant.com) o abra una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-bedjet/issues).
