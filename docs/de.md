# BedJet

BedJet-Bettklima: Heizen, Kühlen, Lüfter und Programme steuern

## Installation

Öffnen Sie in Gladys **Integrationen** und den Store für externe Integrationen, suchen Sie **BedJet** und klicken Sie auf **Installieren**. Warten Sie, bis der Container gestartet ist.

## Konfiguration

Schließen Sie die BedJet-App (das Gerät akzeptiert nur eine Bluetooth-Verbindung), öffnen Sie dann den Tab **Konfiguration**:

- **Bluetooth-Adresse** Ihres BedJet (z. B. `AA:BB:CC:DD:EE:FF`): Das Gerät erscheint nach der Eingabe;
- **Aktualisierungsintervall** in Sekunden (mindestens eine Minute).

## Geräte

Das Gerät **BedJet** bietet: Ein/Aus, Modus (Kühlen, Heizen, Trocknen), Zieltemperatur (19–43 °C), Lüfter (5–100 %), Lufttemperatur und Restzeit. Turbo und verlängerte Wärme sind über Szenen und das Widget verfügbar.

## Szenen und Dashboards

- **Auslöser**: _BedJet-Modus geändert_ (nur bei Änderungen außerhalb von Gladys: Fernbedienung, Taste, App) und _BedJet nicht erreichbar_.
- **Aktionen**: _BedJet-Modus einstellen_ (optional Temperatur, Lüfter, Dauer), _BedJet-Speicher starten_ (M1 bis M3) und _BedJet auslesen_.
- **Widget** _BedJet_: Luft- und Zieltemperatur, aktueller Modus, Tasten Heizen / Kühlen / Turbo / Aus.

## Grenzen

Die Steuerung erfolgt lokal über Bluetooth, ohne Cloud. Der Gladys-Container muss einen Bluetooth-Adapter erreichen: Ohne ihn meldet die Integration das BedJet als nicht erreichbar. Die Bluetooth-Befehle folgen dem BedJet-Protokoll und müssen noch an echter Hardware geprüft werden.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder öffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-bedjet/issues).
