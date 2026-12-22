use gate_core::DynamicRule;
use wasm_bindgen::prelude::*;

#[wasm_bindgen]
pub fn analyze_and_scrub_json(
    content: &str,
    salt: &str,
    rules_json: &str,
    max_preview_chars: usize,
) -> String {
    let dynamic_rules: Vec<DynamicRule> = if rules_json.trim().is_empty() {
        Vec::new()
    } else {
        serde_json::from_str(rules_json).unwrap_or_default()
    };
    let report = gate_core::analyze_and_scrub(content, salt, &dynamic_rules, max_preview_chars);
    serde_json::to_string(&report).unwrap_or_else(|e| format!("{{\"error\":\"{}\"}}", e))
}

#[wasm_bindgen]
pub fn generate_dirty_sample_text(target_bytes: usize, seed: u32) -> String {
    gate_core::generate_dirty_sample(target_bytes, seed)
}

#[wasm_bindgen]
pub fn seal_e2ee_vault_json(
    plaintext: &str,
    passphrase: &str,
    salt_hex: &str,
    nonce_hex: &str,
) -> String {
    match gate_core::seal_e2ee_vault(plaintext, passphrase, salt_hex, nonce_hex) {
        Ok(env) => serde_json::to_string(&env)
            .unwrap_or_else(|e| format!("{{\"error\":\"{}\"}}", e)),
        Err(err) => serde_json::json!({ "error": err }).to_string(),
    }
}

#[wasm_bindgen]
pub fn unseal_e2ee_vault_json(envelope_json: &str, passphrase: &str) -> String {
    let res = gate_core::unseal_e2ee_vault(envelope_json, passphrase);
    serde_json::to_string(&res).unwrap_or_else(|e| format!("{{\"error\":\"{}\"}}", e))
}
