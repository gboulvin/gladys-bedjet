// -----------------------------------------------------------------------------
// Dashboard widget (declared in the manifest `widgets`): the state of the
// BedJet and shortcuts. Registered by index.js with onWidgetGet/onWidgetAction.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { MODES, bedjet } from './bedjet.js';
import { FEATURE, bedjetDevice } from './devices/bedjet.js';

const logger = createLogger({ name: 'widgets' });

export const BEDJET_WIDGET = 'bedjet_status';

// Keys of the `button` actions of the content.
export const WIDGET_ACTIONS = {
  HEAT: 'heat',
  COOL: 'cool',
  TURBO: 'turbo',
  OFF: 'off',
};

const MODE_LABELS = {
  [MODES.OFF]: { en: 'Off', fr: 'Arrêt', de: 'Aus', es: 'Apagado' },
  [MODES.COOL]: { en: 'Cool', fr: 'Froid', de: 'Kühlen', es: 'Frío' },
  [MODES.HEAT]: { en: 'Heat', fr: 'Chaud', de: 'Heizen', es: 'Calor' },
  [MODES.DRY]: { en: 'Dry', fr: 'Sec', de: 'Trocknen', es: 'Seco' },
  [MODES.TURBO]: { en: 'Turbo', fr: 'Turbo', de: 'Turbo', es: 'Turbo' },
  [MODES.EXTENDED_HEAT]: {
    en: 'Extended heat',
    fr: 'Chaleur prolongée',
    de: 'Verlängerte Wärme',
    es: 'Calor prolongado',
  },
};

const UNKNOWN = { en: 'Unknown', fr: 'Inconnu', de: 'Unbekannt', es: 'Desconocido' };

export const WIDGETS = {
  [BEDJET_WIDGET]: {
    async get(gladys, { config }) {
      logger.debug(`onWidgetGet <- ${BEDJET_WIDGET}`);
      if (!config.address) {
        return {
          ttl_seconds: 60,
          components: [
            {
              type: 'text',
              text: {
                en: 'Set the BedJet address in the integration configuration.',
                fr: "Renseignez l'adresse du BedJet dans la configuration de l'intégration.",
                de: 'Geben Sie die BedJet-Adresse in der Konfiguration der Integration ein.',
                es: 'Indique la dirección del BedJet en la configuración de la integración.',
              },
            },
          ],
        };
      }
      const ids = gladys.externalIds('bedjet', config.address);
      const status = bedjet.status;
      const mode = status?.mode;
      return {
        ttl_seconds: 60,
        components: [
          // Live tiles: they follow the published states.
          {
            type: 'value',
            label: {
              en: 'Air temperature',
              fr: "Température de l'air",
              de: 'Lufttemperatur',
              es: 'Temperatura del aire',
            },
            icon: 'thermometer',
            device_feature: ids.feature(FEATURE.AMBIENT_TEMPERATURE),
          },
          {
            type: 'value',
            label: { en: 'Target', fr: 'Cible', de: 'Ziel', es: 'Objetivo' },
            icon: 'target',
            device_feature: ids.feature(FEATURE.TARGET_TEMPERATURE),
          },
          {
            type: 'status',
            items: [
              {
                label: { en: 'Mode', fr: 'Mode', de: 'Modus', es: 'Modo' },
                icon: 'wind',
                value: MODE_LABELS[mode] ?? UNKNOWN,
                color: !mode
                  ? WIDGET_COLORS.NEUTRAL
                  : mode === MODES.OFF
                    ? WIDGET_COLORS.NEUTRAL
                    : WIDGET_COLORS.SUCCESS,
              },
            ],
          },
          ...[
            [WIDGET_ACTIONS.HEAT, MODE_LABELS[MODES.HEAT], 'primary'],
            [WIDGET_ACTIONS.COOL, MODE_LABELS[MODES.COOL], 'primary'],
            [WIDGET_ACTIONS.TURBO, MODE_LABELS[MODES.TURBO], 'secondary'],
            [WIDGET_ACTIONS.OFF, MODE_LABELS[MODES.OFF], 'danger'],
          ].map(([key, label, style]) => ({
            type: 'button',
            label,
            style,
            action: { key, params: {} },
          })),
        ],
      };
    },

    async action(gladys, { actionKey, config }) {
      logger.info(`onWidgetAction <- ${BEDJET_WIDGET}.${actionKey}`);
      if (!Object.values(WIDGET_ACTIONS).includes(actionKey)) {
        throw new Error(`Unknown widget action: ${actionKey}`);
      }
      await bedjet.setMode(actionKey);
      await bedjetDevice.publishCurrent(gladys, config);
      return MODE_LABELS[actionKey];
    },
  },
};

/** Ask the core to re-pull every widget now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
