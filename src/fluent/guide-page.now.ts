import { Record, UiPage } from '@servicenow/sdk/core'

/**
 * Public companion guide for RustBladius: Zero-Exposure Evidence & Log Intake Gate.
 *
 *   URL: /x_snc_rustbladius_guide.do
 */
UiPage({
    $id: Now.ID['rustbladius-guide-page'],
    endpoint: 'x_snc_rustbladius_guide.do',
    category: 'general',
    direct: true,
    description:
        'Rust Bladius public companion guide: Zero-Exposure Evidence & Log Intake Gate running Rust/WASM inside ServiceNow Lux.',
    html: Now.include('../server/guide/guide.html'),
})

Record({
    $id: Now.ID['rustbladius-guide-public'],
    table: 'sys_public',
    data: {
        page: 'x_snc_rustbladius_guide',
        active: 'true',
    },
})
