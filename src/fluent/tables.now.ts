import {
    Acl,
    BooleanColumn,
    DecimalColumn,
    IntegerColumn,
    Record,
    ReferenceColumn,
    StringColumn,
    Table,
} from '@servicenow/sdk/core'

/**
 * Zero-Exposure Evidence & Log Intake Audit Log.
 * Reuses ServiceNow OOTB `task` (for native Related Lists on incident, change_request,
 * and sn_si_incident) and OOTB `sys_attachment` (for sanitized outputs and full-size
 * AES-256-GCM ciphertext blobs uploaded via /api/now/attachment/file).
 * Complements ServiceNow Vault by enforcing pre-upload scrubbing in browser RAM.
 */
export const x_snc_rustbladius_intake_log = Table({
    name: 'x_snc_rustbladius_intake_log',
    label: 'Rust Bladius Intake Audit Log',
    allow_web_service_access: true,
    accessible_from: 'public',
    actions: ['read', 'create', 'update', 'delete'],
    schema: {
        intake_id: StringColumn({
            label: 'Intake ID',
            maxLength: 64,
            mandatory: true,
        }),
        task: ReferenceColumn({
            label: 'Linked Task',
            referenceTable: 'task',
        }),
        file_name: StringColumn({
            label: 'File Name',
            maxLength: 200,
        }),
        file_format: StringColumn({
            label: 'Detected Format',
            maxLength: 64,
        }),
        policy_verdict: StringColumn({
            label: 'Policy Verdict',
            maxLength: 24,
            dropdown: 'dropdown_without_none',
            choices: {
                PASS: { label: 'PASS (Clean)', sequence: 1 },
                WARN: { label: 'WARN (PII Sanitized)', sequence: 2 },
                FAIL: { label: 'FAIL (Raw Upload Blocked)', sequence: 3 },
            },
        }),
        verdict_reason: StringColumn({
            label: 'Verdict Summary',
            maxLength: 500,
        }),
        raw_bytes: IntegerColumn({
            label: 'Raw Bytes (Local RAM)',
        }),
        sanitized_bytes: IntegerColumn({
            label: 'Sanitized Bytes',
        }),
        total_findings: IntegerColumn({
            label: 'Total Findings',
        }),
        secret_count: IntegerColumn({
            label: 'Secrets Redacted',
        }),
        pii_count: IntegerColumn({
            label: 'PII Scrubbed / Tokenized',
        }),
        misconfig_count: IntegerColumn({
            label: 'Policy Misconfigs',
        }),
        tokenized_identities: IntegerColumn({
            label: 'Unique HMAC Identities',
        }),
        raw_sha256: StringColumn({
            label: 'Original File SHA-256',
            maxLength: 64,
        }),
        sanitized_sha256: StringColumn({
            label: 'Sanitized Output SHA-256',
            maxLength: 64,
        }),
        scan_ms: DecimalColumn({
            label: 'Scan Time (ms)',
        }),
        throughput_mb_s: DecimalColumn({
            label: 'Throughput (MB/s)',
        }),
        engine_used: StringColumn({
            label: 'Engine',
            maxLength: 32,
        }),
        sanitized_attachment: ReferenceColumn({
            label: 'Sanitized Attachment',
            referenceTable: 'sys_attachment',
        }),
        e2ee_sealed: BooleanColumn({
            label: 'E2EE Vault Sealed',
            default: false,
        }),
        e2ee_attachment: ReferenceColumn({
            label: 'E2EE Ciphertext Attachment',
            referenceTable: 'sys_attachment',
        }),
        findings_summary: StringColumn({
            label: 'Structured Findings JSON',
            maxLength: 4000,
        }),
    },
})

/**
 * Dynamic Policy Rules table administered directly in ServiceNow.
 * Loaded at runtime into the Rust/WASM Aho-Corasick automaton in browser RAM (< 1 ms)
 * so admins can add new internal token prefixes or policy anchors with zero Rust edits.
 */
export const x_snc_rustbladius_rule = Table({
    name: 'x_snc_rustbladius_rule',
    label: 'Rust Bladius Policy Rule',
    allow_web_service_access: true,
    accessible_from: 'public',
    actions: ['read', 'create', 'update', 'delete'],
    schema: {
        rule_code: StringColumn({
            label: 'Rule Code',
            maxLength: 40,
            mandatory: true,
        }),
        name: StringColumn({
            label: 'Rule Name',
            maxLength: 160,
            mandatory: true,
        }),
        pattern: StringColumn({
            label: 'Prefix or Anchor Pattern',
            maxLength: 160,
            mandatory: true,
        }),
        category: StringColumn({
            label: 'Category',
            maxLength: 24,
            default: 'secret',
            dropdown: 'dropdown_without_none',
            choices: {
                secret: { label: 'Secret / Token', sequence: 1 },
                pii: { label: 'PII', sequence: 2 },
                misconfig: { label: 'Policy Misconfig', sequence: 3 },
            },
        }),
        replacement: StringColumn({
            label: 'Redaction Replacement',
            maxLength: 120,
        }),
        active: BooleanColumn({
            label: 'Active',
            default: true,
        }),
        description: StringColumn({
            label: 'Description',
            maxLength: 400,
        }),
    },
})

// Seed two realistic dynamic rules so ServiceNow admins can test live rule changes immediately
Record({
    $id: Now.ID['rule-acme-service-token'],
    table: 'x_snc_rustbladius_rule',
    data: {
        rule_code: 'ACME-TOK-01',
        name: 'Internal Checkout Service Token',
        pattern: 'acme_tok_',
        category: 'secret',
        replacement: '[REDACTED_ACME_SERVICE_TOKEN]',
        active: true,
        description:
            'Custom internal checkout token prefix managed in ServiceNow and compiled into Rust/WASM at runtime with zero code changes.',
    },
})

Record({
    $id: Now.ID['rule-har-session-header'],
    table: 'x_snc_rustbladius_rule',
    data: {
        rule_code: 'HAR-SESS-02',
        name: 'Custom SSO Session Header',
        pattern: 'x-sso-session:',
        category: 'secret',
        replacement: '[REDACTED_SSO_SESSION]',
        active: true,
        description:
            'Custom SSO header token redacted locally in browser RAM before HAR files reach ServiceNow.',
    },
})

Acl({
    $id: Now.ID['acl-intake-log-read'],
    type: 'record',
    table: 'x_snc_rustbladius_intake_log',
    operation: 'read',
    active: true,
    admin_overrides: true,
    script: 'answer = gs.isLoggedIn();',
})

Acl({
    $id: Now.ID['acl-intake-log-create'],
    type: 'record',
    table: 'x_snc_rustbladius_intake_log',
    operation: 'create',
    active: true,
    admin_overrides: true,
    script: 'answer = gs.isLoggedIn();',
})

Acl({
    $id: Now.ID['acl-intake-log-update'],
    type: 'record',
    table: 'x_snc_rustbladius_intake_log',
    operation: 'update',
    active: true,
    admin_overrides: true,
    script: 'answer = gs.isLoggedIn();',
})

Acl({
    $id: Now.ID['acl-rule-read'],
    type: 'record',
    table: 'x_snc_rustbladius_rule',
    operation: 'read',
    active: true,
    admin_overrides: true,
    script: 'answer = gs.isLoggedIn();',
})

Acl({
    $id: Now.ID['acl-rule-create'],
    type: 'record',
    table: 'x_snc_rustbladius_rule',
    operation: 'create',
    active: true,
    admin_overrides: true,
    script: 'answer = gs.isLoggedIn();',
})

Acl({
    $id: Now.ID['acl-rule-update'],
    type: 'record',
    table: 'x_snc_rustbladius_rule',
    operation: 'update',
    active: true,
    admin_overrides: true,
    script: 'answer = gs.isLoggedIn();',
})
