# BedJet

BedJet bed climate control: heating, cooling, fan, programs

## Installation

In Gladys, open **Integrations**, then the external integrations store, search for **BedJet** and click **Install**. Wait for the container to start.

## Configuration

Close the BedJet app (the device accepts one Bluetooth connection at a time), then open the **Configuration** tab and fill in:

- **Bluetooth address** of your BedJet (e.g. `AA:BB:CC:DD:EE:FF`): the device appears once it is set;
- **Refresh interval** in seconds (one minute minimum).

## Devices

The **BedJet** device exposes: power, mode (cool, heat, dry), target temperature (19–43 °C), fan speed (5–100 %), air temperature and time left. Turbo and extended heat are available from scenes and the widget.

## Scenes and dashboards

- **Triggers**: _BedJet mode changed_ (only for changes made outside Gladys: remote, button, app) and _BedJet unreachable_.
- **Actions**: _Set the BedJet mode_ (with optional temperature, fan speed and duration), _Run a BedJet memory_ (M1 to M3) and _Read the BedJet_.
- **Widget** _BedJet_: air and target temperature, current mode, heat / cool / turbo / off buttons.

## Limits

Control is local, over Bluetooth, with no cloud. The Gladys container must be able to reach a Bluetooth adapter: without one, the integration reports the BedJet as unreachable. The Bluetooth commands follow the BedJet protocol and still need validation on real hardware.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-bedjet/issues).
