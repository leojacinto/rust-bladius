import { Record } from '@servicenow/sdk/core'

const spEmbedWidget = Record({
    $id: Now.ID['rustbladius-sp-embed-widget'],
    table: 'sp_widget',
    data: {
        id: 'x_snc_rustbladius_intake_embed',
        name: 'Rust Bladius Zero-Exposure Intake Native',
        data_table: 'sp_instance',
        template: Now.include('../sp-widget/template.html'),
        client_script: Now.include('../sp-widget/client.txt'),
        script: '(function() {})();',
    },
})

const producerScript = `
(function() {
  var rawMeta = (producer.intake_meta_json || '').toString();
  var sanitizedText = (producer.sanitized_log_text || '').toString();
  var intakeId = 'RB-' + new GlideDateTime().getNumericValue().toString(36).toUpperCase();

  if (rawMeta) {
    try {
      var m = JSON.parse(rawMeta);
      current.work_notes = [
        '[Rust Bladius Zero-Exposure Intake] ' + intakeId,
        'File: ' + (m.file_name || 'log') + ' (' + (m.file_format || 'Log') + ')',
        'Policy Verdict: ' + (m.policy_verdict || 'PASS') + ' - ' + (m.verdict_reason || ''),
        'Findings: ' + (m.secret_count || 0) + ' secrets stripped, ' + (m.pii_count || 0) + ' PII tokenized (' + (m.tokenized_identities || 0) + ' HMAC IDs)',
        'Raw SHA-256: ' + (m.raw_sha256 || ''),
        'Sanitized SHA-256: ' + (m.sanitized_sha256 || ''),
        'Zero raw secrets crossed the wire.'
      ].join('\\n');

      var attSysId = '';
      if (sanitizedText) {
        var gsa = new GlideSysAttachment();
        attSysId = gsa.write(current, 'sanitized_' + (m.file_name || 'evidence.log'), 'text/plain', sanitizedText);
      }

      var logGr = new GlideRecord('x_snc_rustbladius_intake_log');
      logGr.initialize();
      logGr.setValue('intake_id', intakeId);
      logGr.setValue('task', current.getUniqueValue());
      logGr.setValue('file_name', m.file_name || 'evidence.log');
      logGr.setValue('file_format', m.file_format || 'HAR / API Debug Log');
      logGr.setValue('policy_verdict', m.policy_verdict || 'PASS');
      logGr.setValue('verdict_reason', m.verdict_reason || '');
      logGr.setValue('raw_bytes', m.raw_bytes || 0);
      logGr.setValue('sanitized_bytes', m.sanitized_bytes || 0);
      logGr.setValue('total_findings', m.total_findings || 0);
      logGr.setValue('secret_count', m.secret_count || 0);
      logGr.setValue('pii_count', m.pii_count || 0);
      logGr.setValue('misconfig_count', m.misconfig_count || 0);
      logGr.setValue('tokenized_identities', m.tokenized_identities || 0);
      logGr.setValue('raw_sha256', m.raw_sha256 || '');
      logGr.setValue('sanitized_sha256', m.sanitized_sha256 || '');
      logGr.setValue('scan_ms', m.scan_ms || 0);
      logGr.setValue('throughput_mb_s', m.throughput_mb_s || 0);
      logGr.setValue('engine_used', 'Rust/WASM');
      if (attSysId) logGr.setValue('sanitized_attachment', attSysId);
      logGr.setValue('findings_summary', JSON.stringify(m.counts || {}));
      logGr.insert();
    } catch (e) {
      gs.warn('Rust Bladius producer script error: ' + e);
    }
  }
})();
`

const uploadLogProducer = Record({
    $id: Now.ID['rustbladius-upload-log-producer'],
    table: 'sc_cat_item_producer',
    data: {
        name: 'Upload Diagnostic Log or HAR File Safely (Rust Bladius)',
        short_description:
            'Scrub HAR files, API debug logs, configs, and CSVs locally in browser RAM before attaching to a ServiceNow incident.',
        description:
            'Scrub your HAR file or debug log locally in browser RAM below, then click Submit to create a single Incident with only the sanitized attachment and SHA-256 proof.',
        meta: 'upload log, HAR file, diagnostic log, production outage, 502 error, attach log, scrub secrets, PII, Rust Bladius',
        table_name: 'incident',
        sc_catalogs: 'e0d08b13c3330100c8b837659bba8fb4',
        active: true,
        visible_standalone: true,
        availability: 'on_both',
        no_search: false,
        hide_sp: false,
        no_attachment_v2: true,
        script: producerScript,
    },
})

Record({
    $id: Now.ID['rustbladius-rp-short-desc'],
    table: 'item_option_new',
    data: {
        cat_item: uploadLogProducer,
        name: 'short_description',
        question_text: 'Incident Summary',
        type: '6',
        order: 50,
        mandatory: true,
        map_to_field: true,
        field: 'short_description',
        active: true,
    },
})

Record({
    $id: Now.ID['rustbladius-upload-log-lux-widget-var'],
    table: 'item_option_new',
    data: {
        cat_item: uploadLogProducer,
        name: 'rust_bladius_gate',
        question_text: 'Zero-Exposure Log Intake Gate (Browser RAM)',
        type: '14',
        order: 100,
        active: true,
        sp_widget: spEmbedWidget,
    },
})

Record({
    $id: Now.ID['rustbladius-rp-intake-meta'],
    table: 'item_option_new',
    data: {
        cat_item: uploadLogProducer,
        name: 'intake_meta_json',
        question_text: 'Intake Metadata JSON',
        type: '2',
        order: 200,
        active: true,
        visible_standalone: true,
    },
})

Record({
    $id: Now.ID['rustbladius-rp-sanitized-log'],
    table: 'item_option_new',
    data: {
        cat_item: uploadLogProducer,
        name: 'sanitized_log_text',
        question_text: 'Sanitized Log Preview',
        type: '2',
        order: 210,
        active: true,
        visible_standalone: true,
    },
})

// Hide the two staging variables on the catalog form via a clean Catalog UI Policy
const hideStagingPolicy = Record({
    $id: Now.ID['rustbladius-rp-hide-staging-policy'],
    table: 'catalog_ui_policy',
    data: {
        catalog_item: uploadLogProducer,
        short_description: 'Hide internal Rust Bladius staging variables',
        active: true,
        on_load: true,
        applies_catalog: true,
        applies_req_item: false,
        applies_sc_task: false,
        applies_target_record: false,
    },
})

Record({
    $id: Now.ID['rustbladius-rp-hide-meta-action'],
    table: 'catalog_ui_policy_action',
    data: {
        ui_policy: hideStagingPolicy,
        catalog_item: uploadLogProducer,
        catalog_variable: 'IO:intake_meta_json',
        visible: 'false',
    },
})

Record({
    $id: Now.ID['rustbladius-rp-hide-log-action'],
    table: 'catalog_ui_policy_action',
    data: {
        ui_policy: hideStagingPolicy,
        catalog_item: uploadLogProducer,
        catalog_variable: 'IO:sanitized_log_text',
        visible: 'false',
    },
})
