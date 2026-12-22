import {html, css, isServer, nothing} from 'lit';
import {customElement} from 'lit/decorators.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services/src/i18n.js';
import {setDocumentTitle} from '../../utils/document-title.js';
import {
  initGateEngine,
  generateDirtySample,
  runIntakeScan,
  sealE2eeOriginal,
  unsealE2eeOriginal,
  WASM_BYTE_SIZE
} from '../../engine/gate-engine.js';
import {
  fetchTargetRecords,
  fetchDynamicRules,
  fetchIntakeLogs,
  commitZeroExposureVerdict
} from '../../loaders/intake-loader.js';

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${bytes} B`;
}

function makeIntakeId() {
  const ts = Date.now().toString(36).toUpperCase();
  const rnd = Math.floor(Math.random() * 0xffff)
    .toString(16)
    .padStart(4, '0')
    .toUpperCase();
  return `RB-${ts}-${rnd}`;
}

@customElement('x-snc-rustbladius-home-page')
export default class HomePage extends AIUXElement {
  static properties = {
    _wasmReady: {type: Boolean, state: true},
    _engineMode: {type: String, state: true},
    _salt: {type: String, state: true},
    _fileName: {type: String, state: true},
    _scanning: {type: Boolean, state: true},
    _scanError: {type: String, state: true},
    _scanResult: {type: Object, state: true},
    _wasmBenchMs: {type: Number, state: true},
    _jsBenchMs: {type: Number, state: true},
    _dragOver: {type: Boolean, state: true},
    _targetOptions: {type: Array, state: true},
    _selectedTarget: {type: String, state: true},
    _dynamicRules: {type: Array, state: true},
    _passphrase: {type: String, state: true},
    _attachSanitized: {type: Boolean, state: true},
    _e2eeEnvelope: {type: Object, state: true},
    _e2eeSealMs: {type: Number, state: true},
    _e2eeError: {type: String, state: true},
    _e2eeVerifyStatus: {type: String, state: true},
    _committing: {type: Boolean, state: true},
    _commitStatus: {type: Object, state: true},
    _lastOutboundPayload: {type: String, state: true},
    _recentLogs: {type: Array, state: true}
  };

  static styles = css`
    :host {
      display: block;
      min-height: 100%;
      padding: 0.85rem 1.5rem 2.75rem;
      box-sizing: border-box;
      color: #0f172a;
    }
    .toolbar {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 0.75rem;
      padding: 0.7rem 0.95rem;
      margin-bottom: 0.85rem;
      background: #ffffff;
      border: 1px solid #d7dee7;
      border-radius: 6px;
    }
    .group {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.65rem;
    }
    .field {
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      font-size: 0.78rem;
      font-weight: 600;
      color: #334155;
    }
    input[type='text'],
    input[type='password'],
    select {
      font-family: inherit;
      font-size: 0.8rem;
      border: 1px solid #cbd5e1;
      border-radius: 4px;
      padding: 0.34rem 0.55rem;
      background: #ffffff;
      color: #0f172a;
    }
    input.salt-input {
      width: 210px;
    }
    input.pass-input {
      width: 245px;
    }
    .seg {
      display: inline-flex;
      border: 1px solid #cbd5e1;
      border-radius: 4px;
      overflow: hidden;
      background: #ffffff;
    }
    .seg button {
      border: none;
      background: transparent;
      padding: 0.36rem 0.72rem;
      font-size: 0.78rem;
      font-weight: 600;
      color: #334155;
      cursor: pointer;
    }
    .seg button.active-wasm {
      background: #c2410c;
      color: #ffffff;
    }
    .seg button.active-js {
      background: #0b3c5d;
      color: #ffffff;
    }
    .btn {
      border: 1px solid #cbd5e1;
      background: #ffffff;
      color: #0f172a;
      border-radius: 4px;
      padding: 0.38rem 0.75rem;
      font-size: 0.79rem;
      font-weight: 600;
      cursor: pointer;
      font-family: inherit;
    }
    .btn:hover:not(:disabled) {
      background: #f1f5f9;
    }
    .btn:disabled {
      opacity: 0.55;
      cursor: not-allowed;
    }
    .btn-primary {
      background: #0b3c5d;
      border-color: #0b3c5d;
      color: #ffffff;
    }
    .btn-primary:hover:not(:disabled) {
      background: #082c45;
    }
    .btn-accent {
      background: #c2410c;
      border-color: #c2410c;
      color: #ffffff;
    }
    .btn-accent:hover:not(:disabled) {
      background: #9a3412;
    }
    .meta-box {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 0.74rem;
      color: #334155;
      padding: 0.32rem 0.55rem;
      background: #f8fafc;
      border: 1px solid #d7dee7;
      border-radius: 4px;
    }
    .drop-zone {
      background: #ffffff;
      border: 2px dashed #94a3b8;
      border-radius: 6px;
      padding: 1.1rem 1.25rem;
      margin-bottom: 0.9rem;
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 0.85rem;
      transition: border-color 0.15s ease, background 0.15s ease;
    }
    .drop-zone.over {
      border-color: #0b3c5d;
      background: #eff6ff;
    }
    .drop-copy h2 {
      margin: 0 0 0.2rem;
      font-size: 0.95rem;
      color: #0b3c5d;
    }
    .drop-copy p {
      margin: 0;
      font-size: 0.8rem;
      color: #475569;
    }
    .verdict-strip {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 0.75rem;
      padding: 0.75rem 1rem;
      margin-bottom: 0.9rem;
      background: #ffffff;
      border: 1px solid #d7dee7;
      border-left: 5px solid #0b3c5d;
      border-radius: 4px;
    }
    .verdict-strip.verdict-fail {
      border-left-color: #b91c1c;
      background: #fef2f2;
    }
    .verdict-strip.verdict-warn {
      border-left-color: #b45309;
      background: #fffbeb;
    }
    .verdict-strip.verdict-pass {
      border-left-color: #15803d;
      background: #f0fdf4;
    }
    .verdict-label {
      font-size: 0.88rem;
      font-weight: 700;
      color: #0f172a;
    }
    .verdict-sub {
      font-size: 0.8rem;
      color: #334155;
      margin-top: 0.15rem;
    }
    .telemetry-strip {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 0.76rem;
      color: #1e293b;
      display: flex;
      flex-wrap: wrap;
      gap: 0.9rem;
    }
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(175px, 1fr));
      gap: 0.75rem;
      margin-bottom: 0.9rem;
    }
    .kpi {
      background: #ffffff;
      border: 1px solid #d7dee7;
      border-radius: 6px;
      padding: 0.75rem 0.9rem;
    }
    .kpi-label {
      font-size: 0.73rem;
      font-weight: 600;
      color: #475569;
      text-transform: uppercase;
      letter-spacing: 0.03em;
    }
    .kpi-val {
      font-size: 1.35rem;
      font-weight: 700;
      color: #0f172a;
      margin: 0.2rem 0 0.1rem;
      font-variant-numeric: tabular-nums;
    }
    .kpi-val.danger {
      color: #b91c1c;
    }
    .kpi-val.warn {
      color: #b45309;
    }
    .kpi-val.ok {
      color: #15803d;
    }
    .kpi-sub {
      font-size: 0.74rem;
      color: #64748b;
    }
    .two-col {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(380px, 1fr));
      gap: 0.9rem;
      margin-bottom: 0.9rem;
    }
    .panel {
      background: #ffffff;
      border: 1px solid #d7dee7;
      border-radius: 6px;
      padding: 0.95rem 1.05rem;
      margin-bottom: 0.9rem;
    }
    .panel h3 {
      margin: 0 0 0.6rem;
      font-size: 0.9rem;
      font-weight: 700;
      color: #0b3c5d;
    }
    .hash-row {
      display: grid;
      grid-template-columns: 165px 1fr;
      gap: 0.5rem;
      padding: 0.45rem 0;
      border-bottom: 1px solid #eef2f6;
      font-size: 0.78rem;
      align-items: center;
    }
    .hash-row:last-child {
      border-bottom: none;
    }
    .hash-code {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 0.74rem;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      padding: 0.25rem 0.45rem;
      border-radius: 4px;
      word-break: break-all;
      color: #0f172a;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.79rem;
    }
    th,
    td {
      text-align: left;
      padding: 0.5rem 0.6rem;
      border-bottom: 1px solid #e2e8f0;
      vertical-align: top;
    }
    th {
      background: #f8fafc;
      color: #334155;
      font-weight: 600;
    }
    .tag {
      display: inline-block;
      padding: 0.12rem 0.42rem;
      border-radius: 3px;
      font-size: 0.71rem;
      font-weight: 700;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    }
    .tag-fail {
      background: #fee2e2;
      color: #991b1b;
    }
    .tag-warn {
      background: #fef3c7;
      color: #92400e;
    }
    .tag-pass {
      background: #dcfce7;
      color: #166534;
    }
    .diff-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.75rem;
    }
    @media (max-width: 900px) {
      .diff-grid {
        grid-template-columns: 1fr;
      }
    }
    .code-box {
      background: #0f172a;
      color: #e2e8f0;
      padding: 0.7rem;
      border-radius: 4px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 0.73rem;
      max-height: 290px;
      overflow: auto;
      white-space: pre-wrap;
      word-break: break-word;
      margin: 0.35rem 0 0;
    }
    .code-box.raw-box {
      border-left: 4px solid #dc2626;
    }
    .code-box.san-box {
      border-left: 4px solid #16a34a;
    }
    .box-caption {
      font-size: 0.76rem;
      font-weight: 700;
      color: #334155;
    }
    .status-banner {
      padding: 0.65rem 0.85rem;
      border-radius: 4px;
      font-size: 0.8rem;
      margin-top: 0.65rem;
      border-left: 4px solid #15803d;
      background: #f0fdf4;
      color: #166534;
    }
    .status-banner.err {
      border-left-color: #b91c1c;
      background: #fef2f2;
      color: #991b1b;
    }
    .note {
      font-size: 0.77rem;
      color: #475569;
      margin: 0.35rem 0 0;
    }
    .file-input-hidden {
      display: none;
    }
  `;

  constructor() {
    super();
    this._wasmReady = false;
    this._engineMode = 'wasm';
    this._salt = 'perelandra-secops-2026';
    this._fileName = '';
    this._scanning = false;
    this._scanError = '';
    this._scanResult = null;
    this._wasmBenchMs = 0;
    this._jsBenchMs = 0;
    this._dragOver = false;
    this._targetOptions = [];
    this._selectedTarget = '';
    this._dynamicRules = [];
    this._passphrase = '';
    this._attachSanitized = true;
    this._e2eeEnvelope = null;
    this._e2eeSealMs = 0;
    this._e2eeError = '';
    this._e2eeVerifyStatus = '';
    this._committing = false;
    this._commitStatus = null;
    this._lastOutboundPayload = '';
    this._recentLogs = [];
    this._rawBuffer = '';
  }

  static loader(ctx) {
    return {basePath: ctx?.basePath || ''};
  }

  firstUpdated() {
    if (isServer) return;
    setDocumentTitle(i18n.getMessage('Rust Bladius: Zero-Exposure Evidence & Log Intake Gate'));
    this._bootstrap();
  }

  async _bootstrap() {
    try {
      await initGateEngine();
      this._wasmReady = true;
    } catch (err) {
      this._scanError = err?.message || 'Failed to initialize Rust/WASM engine';
    }

    try {
      const [targets, rules, logs] = await Promise.all([
        fetchTargetRecords(),
        fetchDynamicRules(),
        fetchIntakeLogs({limit: 8})
      ]);
      const combined = [...targets.incidents, ...targets.changes];
      this._targetOptions = combined;
      if (combined.length > 0) {
        this._selectedTarget = `${combined[0].table}:${combined[0].sys_id}:${combined[0].number}`;
      }
      this._dynamicRules = rules;
      this._recentLogs = logs;
    } catch (_err) {
      // Non-fatal: user can still run local zero-exposure scans without live records
    }
  }

  async _generateSample(sizeBytes, label) {
    this._scanning = true;
    this._scanError = '';
    this._e2eeEnvelope = null;
    this._commitStatus = null;
    this._wasmBenchMs = 0;
    this._jsBenchMs = 0;
    try {
      const content = await generateDirtySample(sizeBytes, 42);
      this._rawBuffer = content;
      this._fileName = label;
      await this._executeScan(this._engineMode);
    } catch (err) {
      this._scanError = err?.message || 'Sample generation failed';
    } finally {
      this._scanning = false;
    }
  }

  async _handleFileSelected(file) {
    if (!file) return;
    this._scanning = true;
    this._scanError = '';
    this._e2eeEnvelope = null;
    this._commitStatus = null;
    this._wasmBenchMs = 0;
    this._jsBenchMs = 0;
    try {
      const text = await file.text();
      this._rawBuffer = text;
      this._fileName = file.name;
      await this._executeScan(this._engineMode);
    } catch (err) {
      this._scanError = err?.message || 'Failed to read local file';
    } finally {
      this._scanning = false;
    }
  }

  async _executeScan(mode) {
    if (!this._rawBuffer) return;
    this._scanning = true;
    this._scanError = '';
    try {
      const res = await runIntakeScan({
        content: this._rawBuffer,
        salt: this._salt,
        dynamicRules: this._dynamicRules,
        mode,
        maxPreviewChars: 16384
      });
      this._scanResult = res;
      if (mode === 'wasm') {
        this._wasmBenchMs = res.elapsedMs;
      } else {
        this._jsBenchMs = res.elapsedMs;
      }
    } catch (err) {
      this._scanError = err?.message || 'Scan failed';
    } finally {
      this._scanning = false;
    }
  }

  async _switchEngine(mode) {
    this._engineMode = mode;
    if (this._rawBuffer) {
      await this._executeScan(mode);
    }
  }

  async _handleSealVault() {
    if (!this._rawBuffer) return;
    this._e2eeError = '';
    this._e2eeVerifyStatus = '';
    try {
      // Full payload sealed in browser RAM and stored via ServiceNow OOTB Attachment API (sys_attachment)
      const {envelope, elapsedMs} = await sealE2eeOriginal({
        plaintext: this._rawBuffer,
        passphrase: this._passphrase
      });
      this._e2eeEnvelope = envelope;
      this._e2eeSealMs = elapsedMs;
    } catch (err) {
      this._e2eeError = err?.message || 'E2EE encryption failed';
    }
  }

  async _handleVerifyUnseal() {
    if (!this._e2eeEnvelope) return;
    const res = await unsealE2eeOriginal({
      envelopeJson: JSON.stringify(this._e2eeEnvelope),
      passphrase: this._passphrase
    });
    if (res.ok && res.verified_sha256) {
      this._e2eeVerifyStatus = `Verified in browser RAM (${res.elapsedMs} ms): AES-256-GCM tag valid and SHA-256 matches original.`;
    } else {
      this._e2eeVerifyStatus = res.error || 'Verification failed';
    }
  }

  async _handleCommitVerdict() {
    if (!this._scanResult) return;
    this._committing = true;
    this._commitStatus = null;
    try {
      const {report, elapsedMs, throughputMbSec, engineUsed} = this._scanResult;
      const intakeId = makeIntakeId();
      const [targetTable = '', targetSysId = '', targetNumber = ''] = (
        this._selectedTarget || ''
      ).split(':');

      const fileName = this._fileName || 'local-evidence.log';
      const envelopeString = this._e2eeEnvelope ? JSON.stringify(this._e2eeEnvelope) : '';

      const auditPayload = {
        intake_id: intakeId,
        task: targetSysId || '',
        file_name: fileName,
        file_format: report.format_detected,
        policy_verdict: report.policy_verdict,
        verdict_reason: report.verdict_reason,
        raw_bytes: report.raw_bytes,
        sanitized_bytes: report.sanitized_bytes,
        total_findings: report.total_findings,
        secret_count: report.secret_count,
        pii_count: report.pii_count,
        misconfig_count: report.misconfig_count,
        tokenized_identities: report.unique_tokenized_identities,
        raw_sha256: report.raw_sha256,
        sanitized_sha256: report.sanitized_sha256,
        scan_ms: elapsedMs,
        throughput_mb_s: throughputMbSec,
        engine_used: engineUsed,
        e2ee_sealed: Boolean(this._e2eeEnvelope),
        findings_summary: JSON.stringify(report.counts)
      };

      const sanitizedFileName = this._attachSanitized ? `sanitized_${fileName}` : '';
      const e2eeFileName = envelopeString ? `${fileName}.e2ee.json` : '';

      const workNote = [
        `[Rust Bladius Zero-Exposure Intake Gate] ${intakeId}`,
        `File: ${fileName} (${formatBytes(report.raw_bytes)}, ${report.format_detected})`,
        `Policy Verdict: ${report.policy_verdict} (${report.verdict_reason})`,
        `Findings: ${report.secret_count} secrets redacted, ${report.pii_count} PII scrubbed/tokenized (${report.unique_tokenized_identities} unique HMAC identities), ${report.misconfig_count} misconfigs flagged`,
        `Chain-of-Custody Raw SHA-256: ${report.raw_sha256}`,
        `Chain-of-Custody Sanitized SHA-256: ${report.sanitized_sha256}`,
        `Engine: ${engineUsed} (${elapsedMs} ms, ${throughputMbSec} MB/s in browser RAM)`,
        `OOTB Attachment API: ${sanitizedFileName ? `attached ${sanitizedFileName}` : 'metadata only'} | E2EE Vault: ${e2eeFileName ? `attached ${e2eeFileName} (AES-256-GCM ciphertext)` : 'none'}`,
        `Zero raw PII or secrets crossed the wire.`
      ].join('\n');

      this._lastOutboundPayload = JSON.stringify(
        {
          audit_table_post: auditPayload,
          ootb_attachment_api_uploads: [
            ...(sanitizedFileName
              ? [{endpoint: '/api/now/attachment/file', file_name: sanitizedFileName, type: 'sanitized_output'}]
              : []),
            ...(e2eeFileName
              ? [{endpoint: '/api/now/attachment/file', file_name: e2eeFileName, type: 'aes_256_gcm_ciphertext', bytes: envelopeString.length}]
              : [])
          ],
          linked_task_patch: targetNumber
            ? {table: targetTable, number: targetNumber, work_notes: workNote}
            : null
        },
        null,
        2
      );

      const result = await commitZeroExposureVerdict({
        auditPayload,
        targetTable,
        targetSysId,
        workNote,
        sanitizedFileName,
        sanitizedContent: this._attachSanitized ? report.sanitized_preview : '',
        e2eeFileName,
        e2eeEnvelopeJson: envelopeString
      });

      this._commitStatus = {
        ok: true,
        message: `Committed ${intakeId} to x_snc_rustbladius_intake_log${
          result.recordUpdated ? ` (linked via OOTB task ref to ${targetNumber})` : ''
        }${result.sanitizedAttachmentSysId ? ' + attached sanitized output via OOTB sys_attachment' : ''}${
          result.e2eeAttachmentSysId ? ' + attached AES-256-GCM vault via OOTB sys_attachment' : ''
        }. Zero raw PII or secrets transmitted.`
      };

      this._recentLogs = await fetchIntakeLogs({limit: 8});
    } catch (err) {
      this._commitStatus = {
        ok: false,
        message: err?.message || 'Write-back failed'
      };
    } finally {
      this._committing = false;
    }
  }

  _verdictClass(verdict) {
    if (verdict === 'FAIL') return 'verdict-fail';
    if (verdict === 'WARN') return 'verdict-warn';
    return 'verdict-pass';
  }

  _tagClass(status) {
    if (status === 'FAIL') return 'tag-fail';
    if (status === 'WARN') return 'tag-warn';
    return 'tag-pass';
  }

  render() {
    const res = this._scanResult;
    const report = res?.report || null;
    const speedup =
      this._wasmBenchMs > 0 && this._jsBenchMs > 0
        ? (this._jsBenchMs / this._wasmBenchMs).toFixed(1)
        : '';

    return html`
      <div class="toolbar">
        <div class="group">
          <div class="seg" role="group" aria-label=${i18n.getMessage('Scan Engine')}>
            <button
              type="button"
              class=${this._engineMode === 'wasm' ? 'active-wasm' : ''}
              @click=${() => this._switchEngine('wasm')}
            >
              ${i18n.getMessage('Rust/WASM Engine')}
            </button>
            <button
              type="button"
              class=${this._engineMode === 'js' ? 'active-js' : ''}
              @click=${() => this._switchEngine('js')}
            >
              ${i18n.getMessage('JavaScript Baseline')}
            </button>
          </div>

          <label class="field">
            <span>${i18n.getMessage('HMAC Salt')}</span>
            <input
              type="text"
              class="salt-input"
              .value=${this._salt}
              @change=${e => {
                this._salt = e.target.value;
                if (this._rawBuffer) this._executeScan(this._engineMode);
              }}
            />
          </label>

          <label class="field">
            <span>${i18n.getMessage('Target Record')}</span>
            <select
              .value=${this._selectedTarget}
              @change=${e => {
                this._selectedTarget = e.target.value;
              }}
            >
              <option value="">${i18n.getMessage('Audit Log Only (No Record Link)')}</option>
              ${this._targetOptions.map(
                opt => html`
                  <option value="${opt.table}:${opt.sys_id}:${opt.number}">
                    ${opt.number} (${opt.table === 'incident' ? 'INC' : 'CHG'}):
                    ${opt.short_description.slice(0, 48)}
                  </option>
                `
              )}
            </select>
          </label>
        </div>

        <div class="group">
          <span class="meta-box">
            WASM: ${(WASM_BYTE_SIZE / 1024).toFixed(1)} KB |
            SN Rules: ${this._dynamicRules.length} |
            ${this._wasmReady ? i18n.getMessage('Browser RAM Ready') : i18n.getMessage('Initializing...')}
          </span>
          <a class="btn" href="/x_snc_rustbladius_guide.do" target="_blank" rel="noopener">
            ${i18n.getMessage('Architecture Guide')}
          </a>
        </div>
      </div>

      <div
        class="drop-zone ${this._dragOver ? 'over' : ''}"
        @dragover=${e => {
          e.preventDefault();
          this._dragOver = true;
        }}
        @dragleave=${() => {
          this._dragOver = false;
        }}
        @drop=${e => {
          e.preventDefault();
          this._dragOver = false;
          const file = e.dataTransfer?.files?.[0];
          if (file) this._handleFileSelected(file);
        }}
      >
        <div class="drop-copy">
          <h2>${i18n.getMessage('Drop HAR Files, API Debug Logs, Configs, or CSVs Here (Stays in Browser RAM)')}</h2>
          <p>
            ${i18n.getMessage(
              'Files are scrubbed locally in browser RAM before reaching ServiceNow OOTB sys_attachment and Vault. Or generate a realistic checkout/SSO HAR debug trace:'
            )}
          </p>
        </div>

        <div class="group">
          <input
            id="rb-file-input"
            class="file-input-hidden"
            type="file"
            @change=${e => {
              const file = e.target.files?.[0];
              if (file) this._handleFileSelected(file);
            }}
          />
          <button
            type="button"
            class="btn"
            ?disabled=${this._scanning}
            @click=${() => {
              const inp = this.renderRoot?.querySelector('#rb-file-input');
              if (inp) inp.click();
            }}
          >
            ${i18n.getMessage('Choose Local File')}
          </button>
          <button
            type="button"
            class="btn"
            ?disabled=${this._scanning || !this._wasmReady}
            @click=${() => this._generateSample(256 * 1024, 'checkout-sso-256kb.har.log')}
          >
            ${i18n.getMessage('Generate 256 KB HAR Trace')}
          </button>
          <button
            type="button"
            class="btn btn-primary"
            ?disabled=${this._scanning || !this._wasmReady}
            @click=${() => this._generateSample(5 * 1024 * 1024, 'checkout-sso-5mb.har.log')}
          >
            ${i18n.getMessage('Generate 5 MB HAR Trace')}
          </button>
          <button
            type="button"
            class="btn btn-accent"
            ?disabled=${this._scanning || !this._wasmReady}
            @click=${() => this._generateSample(20 * 1024 * 1024, 'checkout-sso-20mb.har.log')}
          >
            ${i18n.getMessage('Generate 20 MB HAR Trace')}
          </button>
        </div>
      </div>

      ${this._scanError
        ? html`<div class="status-banner err">${this._scanError}</div>`
        : nothing}

      ${this._scanning
        ? html`<div class="panel">
            ${i18n.getMessage('Scanning payload in browser RAM with zero network I/O...')}
          </div>`
        : nothing}

      ${report
        ? html`
            <div class="verdict-strip ${this._verdictClass(report.policy_verdict)}">
              <div>
                <div class="verdict-label">
                  ${i18n.getMessage('Local-Only Policy Verdict')}: ${report.policy_verdict}
                  (${this._fileName})
                </div>
                <div class="verdict-sub">${report.verdict_reason}</div>
              </div>
              <div class="telemetry-strip">
                <span>${i18n.getMessage('Engine')}: ${res.engineUsed}</span>
                <span>${i18n.getMessage('Time')}: ${res.elapsedMs} ms</span>
                <span>${i18n.getMessage('Throughput')}: ${res.throughputMbSec} MB/s</span>
                ${speedup
                  ? html`<span>${i18n.getMessage('WASM Speedup')}: ${speedup}x vs JS</span>`
                  : nothing}
              </div>
            </div>

            <div class="kpi-grid">
              <div class="kpi">
                <div class="kpi-label">${i18n.getMessage('Local Payload Size')}</div>
                <div class="kpi-val">${formatBytes(report.raw_bytes)}</div>
                <div class="kpi-sub">
                  ${report.line_count.toLocaleString()} lines | ${report.format_detected}
                </div>
              </div>
              <div class="kpi">
                <div class="kpi-label">${i18n.getMessage('Secrets Stripped')}</div>
                <div class="kpi-val ${report.secret_count > 0 ? 'danger' : 'ok'}">
                  ${report.secret_count.toLocaleString()}
                </div>
                <div class="kpi-sub">
                  Cookies: ${report.counts.session_cookies || 0}, JWT: ${report.counts.jwt_tokens}, SN Rules: ${report.counts.custom_rule_matches || 0}, Keys:
                  ${report.counts.aws_keys + report.counts.api_tokens + report.counts.private_keys + report.counts.high_entropy_secrets}
                </div>
              </div>
              <div class="kpi">
                <div class="kpi-label">${i18n.getMessage('PII Scrubbed & Tokenized')}</div>
                <div class="kpi-val ${report.pii_count > 0 ? 'warn' : 'ok'}">
                  ${report.pii_count.toLocaleString()}
                </div>
                <div class="kpi-sub">
                  ${report.unique_tokenized_identities} unique HMAC IDs | Cards: ${report.counts.credit_cards}, SSN: ${report.counts.ssns}
                </div>
              </div>
              <div class="kpi">
                <div class="kpi-label">${i18n.getMessage('Policy Misconfigs')}</div>
                <div class="kpi-val ${report.misconfig_count > 0 ? 'danger' : 'ok'}">
                  ${report.misconfig_count.toLocaleString()}
                </div>
                <div class="kpi-sub">
                  0.0.0.0/0: ${report.counts.cidr_open_world} | Insecure Storage:
                  ${report.counts.unencrypted_storage}
                </div>
              </div>
              <div class="kpi">
                <div class="kpi-label">${i18n.getMessage('Scan Throughput')}</div>
                <div class="kpi-val">${res.throughputMbSec} MB/s</div>
                <div class="kpi-sub">${res.elapsedMs} ms (${res.engineUsed})</div>
              </div>
            </div>

            <div class="panel">
              <h3>${i18n.getMessage('Tamper-Evident Chain-of-Custody (SHA-256 Computed in Browser RAM)')}</h3>
              <div class="hash-row">
                <strong>${i18n.getMessage('Original Local File SHA-256')}</strong>
                <span class="hash-code">${report.raw_sha256}</span>
              </div>
              <div class="hash-row">
                <strong>${i18n.getMessage('Sanitized Output SHA-256')}</strong>
                <span class="hash-code">${report.sanitized_sha256}</span>
              </div>
            </div>

            <div class="panel">
              <h3>${i18n.getMessage('Local-Only Policy Rules & Detector Breakdown')}</h3>
              <table>
                <thead>
                  <tr>
                    <th scope="col">${i18n.getMessage('Rule')}</th>
                    <th scope="col">${i18n.getMessage('Check')}</th>
                    <th scope="col">${i18n.getMessage('Detector')}</th>
                    <th scope="col">${i18n.getMessage('Status')}</th>
                    <th scope="col">${i18n.getMessage('Matches')}</th>
                  </tr>
                </thead>
                <tbody>
                  ${report.policy_rules.map(
                    r => html`
                      <tr>
                        <td><code>${r.rule_id}</code></td>
                        <td>
                          <strong>${r.title}</strong><br />
                          <span class="note">${r.detail}</span>
                        </td>
                        <td>${r.detector}</td>
                        <td><span class="tag ${this._tagClass(r.status)}">${r.status}</span></td>
                        <td><strong>${r.count.toLocaleString()}</strong></td>
                      </tr>
                    `
                  )}
                </tbody>
              </table>
            </div>

            <div class="panel">
              <h3>${i18n.getMessage('Diff Preview: Raw Local RAM vs Sanitized Outbound')}</h3>
              <p class="note">
                ${i18n.getMessage(
                  'Left pane stays strictly in local browser memory and is never sent over the network. Right pane shows deterministic HMAC blind tokens (USR_xxxxxx) and redactions.'
                )}
              </p>
              <div class="diff-grid">
                <div>
                  <div class="box-caption">${i18n.getMessage('Raw Local RAM (Never Transmitted)')}</div>
                  <pre class="code-box raw-box">${report.raw_preview}</pre>
                </div>
                <div>
                  <div class="box-caption">${i18n.getMessage('Sanitized Output (Safe for ServiceNow & Now Assist)')}</div>
                  <pre class="code-box san-box">${report.sanitized_preview}</pre>
                </div>
              </div>
            </div>

            <div class="two-col">
              <div class="panel">
                <h3>${i18n.getMessage('Optional Hold-Your-Own-Key (E2EE) Vault')}</h3>
                <p class="note">
                  ${i18n.getMessage(
                    'Need to retain unredacted evidence for compliance? Encrypt it in browser RAM with AES-256-GCM + PBKDF2-HMAC-SHA256 (100,000 iterations) before committing pure ciphertext.'
                  )}
                </p>
                <div class="group" style="margin-top: 0.7rem;">
                  <input
                    type="password"
                    class="pass-input"
                    .value=${this._passphrase}
                    placeholder=${i18n.getMessage('Team passphrase (min 6 chars)')}
                    aria-label=${i18n.getMessage('E2EE Vault Passphrase')}
                    @input=${e => {
                      this._passphrase = e.target.value;
                    }}
                  />
                  <button
                    type="button"
                    class="btn btn-primary"
                    ?disabled=${this._passphrase.length < 6}
                    @click=${() => this._handleSealVault()}
                  >
                    ${i18n.getMessage('Seal in Browser RAM (AES-256-GCM)')}
                  </button>
                  ${this._e2eeEnvelope
                    ? html`
                        <button
                          type="button"
                          class="btn"
                          @click=${() => this._handleVerifyUnseal()}
                        >
                          ${i18n.getMessage('Test Unseal in RAM')}
                        </button>
                      `
                    : nothing}
                </div>
                ${this._e2eeError
                  ? html`<div class="status-banner err">${this._e2eeError}</div>`
                  : nothing}
                ${this._e2eeEnvelope
                  ? html`
                      <div class="status-banner">
                        ${i18n.getMessage('Sealed in browser RAM')} (${this._e2eeSealMs} ms) |
                        ${this._e2eeEnvelope.alg} / ${this._e2eeEnvelope.kdf} |
                        ${formatBytes(this._e2eeEnvelope.plaintext_bytes)} encrypted
                      </div>
                    `
                  : nothing}
                ${this._e2eeVerifyStatus
                  ? html`<div class="status-banner">${this._e2eeVerifyStatus}</div>`
                  : nothing}
              </div>

              <div class="panel">
                <h3>${i18n.getMessage('Commit Zero-Exposure Verdict to Perelandra')}</h3>
                <p class="note">
                  ${i18n.getMessage(
                    'Writes ONLY the structured policy verdict, finding counts, SHA-256 chain-of-custody hashes, and optional AES-256-GCM ciphertext to Perelandra. Open DevTools Network tab to verify zero raw PII crosses the wire.'
                  )}
                </p>
                <div class="group" style="margin-top: 0.7rem;">
                  <label class="field">
                    <input
                      type="checkbox"
                      .checked=${this._attachSanitized}
                      @change=${e => {
                        this._attachSanitized = e.target.checked;
                      }}
                    />
                    <span>${i18n.getMessage('Attach sanitized output via OOTB sys_attachment API')}</span>
                  </label>
                  <button
                    type="button"
                    class="btn btn-accent"
                    ?disabled=${this._committing}
                    @click=${() => this._handleCommitVerdict()}
                  >
                    ${this._committing
                      ? i18n.getMessage('Writing to Perelandra...')
                      : i18n.getMessage('Commit Verdict & SHA-256 Proof to Perelandra')}
                  </button>
                </div>
                ${this._commitStatus
                  ? html`
                      <div class="status-banner ${this._commitStatus.ok ? '' : 'err'}">
                        ${this._commitStatus.message}
                      </div>
                    `
                  : nothing}
                ${this._lastOutboundPayload
                  ? html`
                      <div class="box-caption" style="margin-top: 0.65rem;">
                        ${i18n.getMessage('Exact Outbound Wire Payload Sent to Perelandra:')}
                      </div>
                      <pre class="code-box san-box">${this._lastOutboundPayload}</pre>
                    `
                  : nothing}
              </div>
            </div>
          `
        : nothing}

      ${this._recentLogs.length > 0
        ? html`
            <div class="panel">
              <h3>${i18n.getMessage('Recent Zero-Exposure Intake Audit Records on Perelandra')}</h3>
              <table>
                <thead>
                  <tr>
                    <th scope="col">${i18n.getMessage('Intake ID')}</th>
                    <th scope="col">${i18n.getMessage('File')}</th>
                    <th scope="col">${i18n.getMessage('Verdict')}</th>
                    <th scope="col">${i18n.getMessage('Findings')}</th>
                    <th scope="col">${i18n.getMessage('Engine / Speed')}</th>
                    <th scope="col">${i18n.getMessage('Linked Record')}</th>
                    <th scope="col">${i18n.getMessage('E2EE Vault')}</th>
                  </tr>
                </thead>
                <tbody>
                  ${this._recentLogs.map(
                    log => html`
                      <tr>
                        <td><code>${log.intake_id}</code></td>
                        <td>${log.file_name} (${formatBytes(log.raw_bytes)})</td>
                        <td>
                          <span class="tag ${this._tagClass(log.policy_verdict)}">
                            ${log.policy_verdict}
                          </span>
                        </td>
                        <td>
                          ${log.secret_count} secrets, ${log.pii_count} PII, ${log.misconfig_count} cfg
                        </td>
                        <td>${log.engine_used} (${log.scan_ms} ms, ${log.throughput_mb_s} MB/s)</td>
                        <td>${log.task_number || 'Audit Only'}</td>
                        <td>${log.e2ee_sealed ? 'AES-256-GCM (sys_attachment)' : 'No'}</td>
                      </tr>
                    `
                  )}
                </tbody>
              </table>
            </div>
          `
        : nothing}
    `;
  }
}
