import {navLayoutContext} from '@servicenow/aiux/aiux-components-nav';
import {i18n} from '@servicenow/aiux/aiux-services/src/i18n.js';
import {RustBladiusTheme} from './theme.js';

/** Official ServiceNow Lux base icon names (without -outline). */
const NAV_ITEMS = [
  {icon: 'dashboard-dial', getTitle: () => i18n.getMessage('Evidence Intake Gate'), path: '/home'},
  {icon: 'user-lock', getTitle: () => i18n.getMessage('E2EE Vault Unseal'), path: '/vault'},
  {
    icon: 'triangle-exclamation',
    getTitle: () => i18n.getMessage('Policy Rules'),
    path: '/list/x_snc_rustbladius_rule'
  },
  {
    icon: 'document-blank',
    getTitle: () => i18n.getMessage('Intake Audit Log'),
    path: '/list/x_snc_rustbladius_intake_log'
  },
  {icon: 'fire', getTitle: () => i18n.getMessage('Active Incidents'), path: '/list/incident'},
  {icon: 'checklist', getTitle: () => i18n.getMessage('Active Changes'), path: '/list/change_request'}
];

export function resolveActivePath(pagePath) {
  if (!pagePath) return '';
  const record = pagePath.match(/^\/record\/([^/]+)/);
  return record ? `/list/${record[1]}` : pagePath;
}

export default {
  appTheme: RustBladiusTheme,
  applicationLayout: 'aiux-nav-layout',

  setup(ctx) {
    const activePath = resolveActivePath(ctx?.pagePath);

    navLayoutContext.set({
      ...navLayoutContext.get(),
      appTitle: i18n.getMessage('Rust Bladius: Zero-Exposure Evidence & Log Intake Gate'),
      features: {
        menus: false,
        logo: true,
        userSession: false,
        profile: true,
        helpPanel: false,
        chat: ctx?.chat?.enabled === true
      },
      items: NAV_ITEMS.map(item => ({
        icon: item.icon,
        title: item.getTitle(),
        action: {type: 'navigate', path: item.path},
        ...(activePath === item.path && {active: true})
      })),
      defaultLogoFull: 'servicenow',
      defaultLogoIcon: 'servicenow'
    });
  },

  teardown() {
    navLayoutContext.set({
      items: [],
      defaultLogoFull: null,
      defaultLogoIcon: null
    });
  }
};
