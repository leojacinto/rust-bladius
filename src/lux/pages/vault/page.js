import {html, css, isServer, nothing} from 'lit';
import {customElement} from 'lit/decorators.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services/src/i18n.js';
import {setDocumentTitle} from '../../utils/document-title.js';
import {fetchIntakeLogs, fetchOotbAttachmentText} from '../../loaders/intake-loader.js';
import {unsealE2eeOriginal} from '../../engine/gate-engine.js';

@customElement('x-snc-rustbladius-vault-page')
export default class VaultPage extends AIUXElement {
  static properties = {
    _loading: {type: Boolean, state: true},
    _error: {type: String, state: true},
    _vaultRows: {type: Array, state: true},
    _selectedSysId: {type: String, state: true},
    _passphrase: {type: String, state: true},
    _unsealing: {type: Boolean, state: true},
    _unsealResult: {type: Object, state: true}
  };

  static styles = css`
    :host {
      display: block;
      min-height: 100%;
      padding: 0.9rem 1.5rem 2.5rem;
      box-sizing: border-box;
      color: #0f172a;
    }
    .bar {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 0.75rem;
      padding: 0.75rem 1rem;
      background: #ffffff;
      border: 1px solid #d7dee7;
      border-radius: 6px;
      margin-bottom: 1rem;
    }
    .bar-title {
      font-size: 0.95rem;
      font-weight: 700;
      color: #0b3c5d;
    }
    .bar-sub {
      font-size: 0.8rem;
      color: #475569;
    }
    .grid {
      display: grid;
      grid-template-columns: minmax(280px, 1fr) minmax(360px, 1.5fr);
      gap: 1rem;
    }
    @media (max-width: 900px) {
      .grid {
        grid-template-columns: 1fr;
      }
    }
    .panel {
      background: #ffffff;
      border: 1px solid #d7dee7;
      border-radius: 6px;
      padding: 1rem;
    }
    .panel h2 {
      margin: 0 0 0.75rem;
      font-size: 0.92rem;
      font-weight: 700;
      color: #0b3c5d;
    }
    .vault-item {
      width: 100%;
      text-align: left;
      background: #f8fafc;
      border: 1px solid #d7dee7;
      border-radius: 4px;
      padding: 0.7rem 0.8rem;
      margin-bottom: 0.5rem;
      cursor: pointer;
      font-family: inherit;
    }
    .vault-item.active {
      border-color: #0b3c5d;
      background: #eff6ff;
    }
    .vault-item-top {
      display: flex;
      justify-content: space-between;
      font-size: 0.82rem;
      font-weight: 700;
      color: #0f172a;
    }
    .vault-item-meta {
      font-size: 0.75rem;
      color: #475569;
      margin-top: 0.2rem;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    }
    .form-row {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
      margin: 0.75rem 0;
    }
    input[type='password'] {
      flex: 1;
      min-width: 200px;
      padding: 0.45rem 0.65rem;
      border: 1px solid #cbd5e1;
      border-radius: 4px;
      font-size: 0.84rem;
      font-family: inherit;
    }
    button.primary {
      background: #0b3c5d;
      color: #ffffff;
      border: none;
      border-radius: 4px;
      padding: 0.45rem 0.9rem;
      font-size: 0.82rem;
      font-weight: 600;
      cursor: pointer;
    }
    button.secondary {
      background: #ffffff;
      color: #0b3c5d;
      border: 1px solid #cbd5e1;
      border-radius: 4px;
      padding: 0.4rem 0.75rem;
      font-size: 0.8rem;
      font-weight: 600;
      cursor: pointer;
    }
    pre {
      margin: 0.65rem 0 0;
      padding: 0.75rem;
      background: #0f172a;
      color: #e2e8f0;
      border-radius: 4px;
      font-size: 0.76rem;
      overflow-x: auto;
      max-height: 360px;
      white-space: pre-wrap;
      word-break: break-word;
    }
    .status-ok {
      padding: 0.6rem 0.8rem;
      border-left: 4px solid #15803d;
      background: #f0fdf4;
      color: #166534;
      font-size: 0.82rem;
      border-radius: 4px;
      margin-top: 0.5rem;
    }
    .status-err {
      padding: 0.6rem 0.8rem;
      border-left: 4px solid #b91c1c;
      background: #fef2f2;
      color: #991b1b;
      font-size: 0.82rem;
      border-radius: 4px;
      margin-top: 0.5rem;
    }
    .mono {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 0.76rem;
      color: #334155;
      word-break: break-all;
    }
    .empty {
      color: #64748b;
      font-size: 0.84rem;
      padding: 0.5rem 0;
    }
  `;

  constructor() {
    super();
    this._loading = true;
    this._error = '';
    this._vaultRows = [];
    this._selectedSysId = '';
    this._passphrase = '';
    this._unsealing = false;
    this._unsealResult = null;
  }

  static loader(ctx) {
    return {basePath: ctx?.basePath || ''};
  }

  firstUpdated() {
    if (isServer) return;
    setDocumentTitle(i18n.getMessage('Rust Bladius: E2EE Vault Unseal'));
    this._loadVaults();
  }

  async _loadVaults() {
    this._loading = true;
    this._error = '';
    try {
      const rows = await fetchIntakeLogs({sealedOnly: true, limit: 25});
      this._vaultRows = rows;
      if (rows.length > 0 && !this._selectedSysId) {
        this._selectedSysId = rows[0].sys_id;
      }
    } catch (err) {
      this._error = err?.message || 'Unable to load sealed vault records';
    } finally {
      this._loading = false;
    }
  }

  async _handleUnseal() {
    const row = this._vaultRows.find(r => r.sys_id === this._selectedSysId);
    if (!row || !row.e2ee_attachment_sys_id) {
      this._unsealResult = {
        ok: false,
        error: 'No OOTB sys_attachment ciphertext found for this intake record.'
      };
      return;
    }
    this._unsealing = true;
    this._unsealResult = null;
    try {
      const envelopeJson = await fetchOotbAttachmentText(row.e2ee_attachment_sys_id);
      this._unsealResult = await unsealE2eeOriginal({
        envelopeJson,
        passphrase: this._passphrase
      });
    } catch (err) {
      this._unsealResult = {ok: false, error: err?.message || 'Decryption failed'};
    } finally {
      this._unsealing = false;
    }
  }

  render() {
    const selected = this._vaultRows.find(r => r.sys_id === this._selectedSysId) || null;
    return html`
      <div class="bar">
        <div>
          <div class="bar-title">
            ${i18n.getMessage('Hold-Your-Own-Key (E2EE) Vault Decryptor')}
          </div>
          <div class="bar-sub">
            ${i18n.getMessage(
              'ServiceNow stores only AES-256-GCM ciphertext. Decryption and SHA-256 verification execute strictly in browser RAM.'
            )}
          </div>
        </div>
        <button class="secondary" type="button" @click=${() => this._loadVaults()}>
          ${i18n.getMessage('Refresh Sealed Records')}
        </button>
      </div>

      ${this._error ? html`<div class="status-err">${this._error}</div>` : nothing}

      <div class="grid">
        <div class="panel">
          <h2>${i18n.getMessage('Sealed Intake Records on Perelandra')}</h2>
          ${this._loading
            ? html`<div class="empty">${i18n.getMessage('Loading sealed vault records...')}</div>`
            : this._vaultRows.length === 0
              ? html`<div class="empty">
                  ${i18n.getMessage(
                    'No E2EE sealed records found yet. Seal an intake bundle on the Evidence Intake Gate page to test decryption here.'
                  )}
                </div>`
              : this._vaultRows.map(
                  row => html`
                    <button
                      type="button"
                      class="vault-item ${row.sys_id === this._selectedSysId ? 'active' : ''}"
                      @click=${() => {
                        this._selectedSysId = row.sys_id;
                        this._unsealResult = null;
                      }}
                    >
                      <div class="vault-item-top">
                        <span>${row.file_name || row.intake_id}</span>
                        <span>${row.task_number || row.policy_verdict}</span>
                      </div>
                      <div class="vault-item-meta">
                        ${row.intake_id} | SHA-256: ${(row.raw_sha256 || '').slice(0, 16)}...
                      </div>
                    </button>
                  `
                )}
        </div>

        <div class="panel">
          <h2>${i18n.getMessage('Local Browser-RAM Unseal')}</h2>
          ${!selected
            ? html`<div class="empty">
                ${i18n.getMessage('Select a sealed intake record on the left to inspect its ciphertext envelope.')}
              </div>`
            : html`
                <div class="mono">
                  <strong>${i18n.getMessage('Intake ID')}:</strong> ${selected.intake_id}<br />
                  <strong>${i18n.getMessage('Expected Raw SHA-256')}:</strong> ${selected.raw_sha256}<br />
                  <strong>${i18n.getMessage('Linked Task')}:</strong>
                  ${selected.task_number || i18n.getMessage('Unlinked')}<br />
                  <strong>${i18n.getMessage('OOTB Ciphertext Attachment')}:</strong>
                  ${selected.e2ee_attachment_sys_id || i18n.getMessage('None')}
                </div>

                <div class="form-row">
                  <input
                    type="password"
                    .value=${this._passphrase}
                    placeholder=${i18n.getMessage('Enter Hold-Your-Own-Key passphrase')}
                    aria-label=${i18n.getMessage('Vault Passphrase')}
                    @input=${e => {
                      this._passphrase = e.target.value;
                    }}
                  />
                  <button
                    class="primary"
                    type="button"
                    ?disabled=${this._unsealing || !this._passphrase}
                    @click=${() => this._handleUnseal()}
                  >
                    ${this._unsealing
                      ? i18n.getMessage('Decrypting in RAM...')
                      : i18n.getMessage('Unseal in Browser RAM')}
                  </button>
                </div>

                ${this._unsealResult
                  ? this._unsealResult.ok
                    ? html`
                        <div class="status-ok">
                          ${i18n.getMessage('Decrypted in browser RAM')} (${this._unsealResult.elapsedMs} ms) |
                          ${i18n.getMessage('SHA-256 Verified')}:
                          ${this._unsealResult.verified_sha256 ? 'YES' : 'NO'}
                        </div>
                        <pre>${this._unsealResult.plaintext_preview}</pre>
                      `
                    : html`<div class="status-err">${this._unsealResult.error}</div>`
                  : html`
                      <div class="empty">
                        ${i18n.getMessage(
                          'Ciphertext is stored as a native ServiceNow sys_attachment (.e2ee.json). Enter your passphrase above to fetch and decrypt strictly in browser RAM.'
                        )}
                      </div>
                    `}
              `}
        </div>
      </div>
    `;
  }
}
