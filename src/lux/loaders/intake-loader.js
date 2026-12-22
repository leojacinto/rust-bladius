import {aiuxFetch} from '@servicenow/aiux/aiux-components-core';

const INTAKE_TABLE = 'x_snc_rustbladius_intake_log';
const RULE_TABLE = 'x_snc_rustbladius_rule';

/**
 * Fetches active admin-managed policy rules from ServiceNow (`x_snc_rustbladius_rule`)
 * so Rust/WASM compiles them into an Aho-Corasick automaton at runtime (< 1 ms) with zero code changes.
 */
export async function fetchDynamicRules() {
  const qs = new URLSearchParams({
    sysparm_query: 'active=true^ORDERBYrule_code',
    sysparm_fields: 'sys_id,rule_code,name,pattern,category,replacement',
    sysparm_display_value: 'all',
    sysparm_exclude_reference_link: 'true',
    sysparm_limit: '100'
  }).toString();

  const res = await aiuxFetch(`/api/now/table/${RULE_TABLE}?${qs}`, {
    headers: {Accept: 'application/json'}
  });
  if (!res.ok) return [];
  const data = await res.json();
  const rows = Array.isArray(data?.result) ? data.result : [];
  return rows
    .map(r => ({
      rule_code: disp(r.rule_code),
      name: disp(r.name),
      pattern: val(r.pattern),
      category: val(r.category) || 'secret',
      replacement: val(r.replacement)
    }))
    .filter(r => r.pattern);
}

function val(cell) {
  if (cell == null) return '';
  return typeof cell === 'object' ? (cell.value ?? '') : cell;
}

function disp(cell) {
  if (cell == null) return '';
  if (typeof cell === 'object') return cell.display_value || cell.value || '';
  return cell;
}

/**
 * Loads live Perelandra OOTB `incident` and `change_request` records (both extend `task`).
 */
export async function fetchTargetRecords() {
  const incQs = new URLSearchParams({
    sysparm_query: 'active=true^short_descriptionISNOTEMPTY^ORDERBYDESCsys_updated_on',
    sysparm_fields: 'sys_id,number,short_description,priority,state',
    sysparm_display_value: 'all',
    sysparm_exclude_reference_link: 'true',
    sysparm_limit: '15'
  }).toString();

  const chgQs = new URLSearchParams({
    sysparm_query: 'active=true^short_descriptionISNOTEMPTY^ORDERBYDESCsys_updated_on',
    sysparm_fields: 'sys_id,number,short_description,risk,state',
    sysparm_display_value: 'all',
    sysparm_exclude_reference_link: 'true',
    sysparm_limit: '15'
  }).toString();

  const [incRes, chgRes] = await Promise.allSettled([
    aiuxFetch(`/api/now/table/incident?${incQs}`, {headers: {Accept: 'application/json'}}),
    aiuxFetch(`/api/now/table/change_request?${chgQs}`, {headers: {Accept: 'application/json'}})
  ]);

  const parse = async res => {
    if (res.status !== 'fulfilled' || !res.value.ok) return [];
    const j = await res.value.json();
    return Array.isArray(j?.result) ? j.result : [];
  };

  const [incRows, chgRows] = await Promise.all([parse(incRes), parse(chgRes)]);

  return {
    incidents: incRows.map(r => ({
      table: 'incident',
      sys_id: val(r.sys_id),
      number: disp(r.number),
      short_description: disp(r.short_description),
      meta: disp(r.priority) || disp(r.state)
    })),
    changes: chgRows.map(r => ({
      table: 'change_request',
      sys_id: val(r.sys_id),
      number: disp(r.number),
      short_description: disp(r.short_description),
      meta: disp(r.risk) || disp(r.state)
    }))
  };
}

/**
 * Uploads a sanitized file or AES-256-GCM ciphertext blob via ServiceNow's OOTB Attachment API
 * (`/api/now/attachment/file`) so native ACLs, retention, virus scanning, and Activity Streams apply.
 */
export async function uploadOotbAttachment({tableName, tableSysId, fileName, content, contentType = 'text/plain'}) {
  const qs = new URLSearchParams({
    table_name: tableName,
    table_sys_id: tableSysId,
    file_name: fileName
  }).toString();

  const res = await aiuxFetch(`/api/now/attachment/file?${qs}`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': contentType
    },
    body: content
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`OOTB Attachment API upload failed (HTTP ${res.status}): ${errText.slice(0, 160)}`);
  }

  const json = await res.json();
  return json?.result || null;
}

/**
 * Downloads an E2EE ciphertext attachment from ServiceNow OOTB `sys_attachment` into browser RAM
 * for local AES-256-GCM decryption.
 */
export async function fetchOotbAttachmentText(attachmentSysId) {
  const res = await aiuxFetch(`/api/now/attachment/${attachmentSysId}/file`, {
    headers: {Accept: 'application/json, text/plain, */*'}
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch E2EE attachment (HTTP ${res.status})`);
  }
  return res.text();
}

/**
 * Fetches recent intake audit logs (using native `task` and `sys_attachment` references).
 */
export async function fetchIntakeLogs({sealedOnly = false, limit = 25} = {}) {
  const query = sealedOnly
    ? 'e2ee_sealed=true^ORDERBYDESCsys_created_on'
    : 'ORDERBYDESCsys_created_on';
  const qs = new URLSearchParams({
    sysparm_query: query,
    sysparm_fields:
      'sys_id,intake_id,task,file_name,file_format,policy_verdict,verdict_reason,raw_bytes,sanitized_bytes,total_findings,secret_count,pii_count,misconfig_count,tokenized_identities,raw_sha256,sanitized_sha256,scan_ms,throughput_mb_s,engine_used,sanitized_attachment,e2ee_sealed,e2ee_attachment,sys_created_on',
    sysparm_display_value: 'all',
    sysparm_exclude_reference_link: 'true',
    sysparm_limit: String(limit)
  }).toString();

  const res = await aiuxFetch(`/api/now/table/${INTAKE_TABLE}?${qs}`, {
    headers: {Accept: 'application/json'}
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch intake logs (HTTP ${res.status})`);
  }
  const data = await res.json();
  const rows = Array.isArray(data?.result) ? data.result : [];
  return rows.map(r => ({
    sys_id: val(r.sys_id),
    intake_id: disp(r.intake_id),
    task_sys_id: val(r.task),
    task_number: disp(r.task),
    file_name: disp(r.file_name),
    file_format: disp(r.file_format),
    policy_verdict: val(r.policy_verdict) || disp(r.policy_verdict),
    verdict_reason: disp(r.verdict_reason),
    raw_bytes: Number(val(r.raw_bytes) || 0),
    sanitized_bytes: Number(val(r.sanitized_bytes) || 0),
    total_findings: Number(val(r.total_findings) || 0),
    secret_count: Number(val(r.secret_count) || 0),
    pii_count: Number(val(r.pii_count) || 0),
    misconfig_count: Number(val(r.misconfig_count) || 0),
    tokenized_identities: Number(val(r.tokenized_identities) || 0),
    raw_sha256: disp(r.raw_sha256),
    sanitized_sha256: disp(r.sanitized_sha256),
    scan_ms: Number(val(r.scan_ms) || 0),
    throughput_mb_s: Number(val(r.throughput_mb_s) || 0),
    engine_used: disp(r.engine_used),
    sanitized_attachment_sys_id: val(r.sanitized_attachment),
    e2ee_sealed: String(val(r.e2ee_sealed)) === 'true',
    e2ee_attachment_sys_id: val(r.e2ee_attachment),
    sys_created_on: disp(r.sys_created_on)
  }));
}

/**
 * Commits ONLY zero-exposure outputs to Perelandra using native ServiceNow APIs:
 *  1. Inserts an audit row into x_snc_rustbladius_intake_log with native `task` ReferenceColumn
 *  2. Optionally attaches the sanitized output via OOTB `/api/now/attachment/file`
 *  3. Optionally attaches the pure AES-256-GCM ciphertext envelope via OOTB `/api/now/attachment/file`
 *  4. Links those `sys_attachment` sys_ids onto the audit row and posts a work note to the `task`
 */
export async function commitZeroExposureVerdict({
  auditPayload,
  targetTable,
  targetSysId,
  workNote,
  sanitizedFileName,
  sanitizedContent,
  e2eeFileName,
  e2eeEnvelopeJson
}) {
  const auditRes = await aiuxFetch(`/api/now/table/${INTAKE_TABLE}`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(auditPayload)
  });

  if (!auditRes.ok) {
    const errText = await auditRes.text();
    throw new Error(`Audit table write failed (HTTP ${auditRes.status}): ${errText.slice(0, 180)}`);
  }

  const auditJson = await auditRes.json();
  const createdSysId = auditJson?.result?.sys_id || '';

  let sanitizedAttachmentSysId = '';
  let e2eeAttachmentSysId = '';

  // Attach sanitized output via OOTB sys_attachment API (to the linked task if present, else audit log)
  if (sanitizedContent && sanitizedFileName) {
    const attTargetTable = targetTable && targetSysId ? targetTable : INTAKE_TABLE;
    const attTargetSysId = targetTable && targetSysId ? targetSysId : createdSysId;
    const att = await uploadOotbAttachment({
      tableName: attTargetTable,
      tableSysId: attTargetSysId,
      fileName: sanitizedFileName,
      content: sanitizedContent,
      contentType: 'text/plain; charset=utf-8'
    });
    sanitizedAttachmentSysId = att?.sys_id || '';
  }

  // Attach pure AES-256-GCM ciphertext envelope via OOTB sys_attachment API (no 40 KB cap!)
  if (e2eeEnvelopeJson && e2eeFileName && createdSysId) {
    const e2eeAtt = await uploadOotbAttachment({
      tableName: INTAKE_TABLE,
      tableSysId: createdSysId,
      fileName: e2eeFileName,
      content: e2eeEnvelopeJson,
      contentType: 'application/json; charset=utf-8'
    });
    e2eeAttachmentSysId = e2eeAtt?.sys_id || '';
  }

  // Link the OOTB sys_attachment references back onto the audit row
  if (createdSysId && (sanitizedAttachmentSysId || e2eeAttachmentSysId)) {
    const patchBody = {};
    if (sanitizedAttachmentSysId) patchBody.sanitized_attachment = sanitizedAttachmentSysId;
    if (e2eeAttachmentSysId) patchBody.e2ee_attachment = e2eeAttachmentSysId;
    await aiuxFetch(`/api/now/table/${INTAKE_TABLE}/${createdSysId}`, {
      method: 'PATCH',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(patchBody)
    });
  }

  let recordUpdated = false;
  if (targetTable && targetSysId && workNote) {
    const patchRes = await aiuxFetch(`/api/now/table/${targetTable}/${targetSysId}`, {
      method: 'PATCH',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({work_notes: workNote})
    });
    recordUpdated = patchRes.ok;
  }

  return {
    auditSysId: createdSysId,
    sanitizedAttachmentSysId,
    e2eeAttachmentSysId,
    recordUpdated
  };
}
