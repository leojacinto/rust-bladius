import '@servicenow/sdk/global'

declare global {
    namespace Now {
        namespace Internal {
            interface Keys extends KeysRegistry {
                explicit: {
                    'acl-intake-log-create': {
                        table: 'sys_security_acl'
                        id: '6237533b90eb49ff9a9f83e0d1f7b870'
                    }
                    'acl-intake-log-read': {
                        table: 'sys_security_acl'
                        id: '3492062374824c02a27b5b6fe9f92a82'
                    }
                    'acl-intake-log-update': {
                        table: 'sys_security_acl'
                        id: '146c57e36f364b5aa8d8d194d1bfabfb'
                    }
                    'acl-rule-create': {
                        table: 'sys_security_acl'
                        id: 'b60da9f44547474aa09e0cdc7bd3ae88'
                    }
                    'acl-rule-read': {
                        table: 'sys_security_acl'
                        id: 'e562ce2d021f4fc5af96c92351864f5a'
                    }
                    'acl-rule-update': {
                        table: 'sys_security_acl'
                        id: 'befe8aef83e54b05a1c0cac3130c2111'
                    }
                    'aiux-color-swatch|rustbladius': {
                        table: 'sys_aix_color_swatch'
                        id: 'd755adc5f9a422cd1d1b7626db0cb815'
                    }
                    'aiux-dependency|document-title.js': {
                        table: 'sys_aix_dependency'
                        id: '59f6fc549f95cc09bed5b61622ea02c0'
                    }
                    'aiux-dependency|intake-loader.js': {
                        table: 'sys_aix_dependency'
                        id: '30ba6b50f99c0f1988773ae569de6883'
                    }
                    'aiux-experience-extension|experience-extension': {
                        table: 'sys_aix_experience_extension'
                        id: '46a47d202984a263341123f2755af015'
                        deleted: true
                    }
                    'aiux-experience-page-rel|x-snc-rustbladius-home-page': {
                        table: 'sys_aix_experience_page_rel'
                        id: '68301efb8a39c029d0ae114e7d1c6984'
                    }
                    'aiux-experience-page-rel|x-snc-rustbladius-list-page': {
                        table: 'sys_aix_experience_page_rel'
                        id: '8d53fa1ead666efc476394b7050d934a'
                    }
                    'aiux-experience-page-rel|x-snc-rustbladius-record-page': {
                        table: 'sys_aix_experience_page_rel'
                        id: 'b8194e770006194450a3af02bbd2e5c8'
                    }
                    'aiux-experience-page-rel|x-snc-rustbladius-slate-page': {
                        table: 'sys_aix_experience_page_rel'
                        id: '095f614b8c49bd266bc6c7328d3ba8c2'
                        deleted: true
                    }
                    'aiux-experience-page-rel|x-snc-rustbladius-vault-page': {
                        table: 'sys_aix_experience_page_rel'
                        id: '2f48645d83beff431c89b018d5971ce4'
                    }
                    'aiux-experience-prop|appPlatform': {
                        table: 'sys_aix_experience_properties'
                        id: '74b28b91a28c782602611f2717392d6b'
                    }
                    'aiux-experience-prop|appTailwindCss': {
                        table: 'sys_aix_experience_properties'
                        id: '3cd42f51f8efecab7dc4941b9db74344'
                    }
                    'aiux-experience|rustbladius': {
                        table: 'sys_aix_experience'
                        id: 'b9cf42e4d644ed01b143c314af8deaa6'
                    }
                    'aiux-layout-widget|lifecycle': {
                        table: 'sys_aix_widget'
                        id: '074aa17805e85118276df1dc9c199a68'
                    }
                    'aiux-m2m-widget-dep|x-snc-rustbladius-home-page|document-title.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: '1628a7fe387401492c344b2387500fbe'
                    }
                    'aiux-m2m-widget-dep|x-snc-rustbladius-home-page|intake-loader.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: 'dfebe8ba3d0835ffbcb46cdcf61c6308'
                    }
                    'aiux-m2m-widget-dep|x-snc-rustbladius-list-page|document-title.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: 'c03d4a675e6e3cef9bd699d190828857'
                    }
                    'aiux-m2m-widget-dep|x-snc-rustbladius-record-page|document-title.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: '8a0056a3d5fce73b7dfedfa894b8a36b'
                    }
                    'aiux-m2m-widget-dep|x-snc-rustbladius-slate-page|document-title.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: '079102864de368a9a0fada41833a1fe5'
                        deleted: true
                    }
                    'aiux-m2m-widget-dep|x-snc-rustbladius-vault-page|document-title.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: 'd03dc5bd369e265de98ef80851541f96'
                    }
                    'aiux-m2m-widget-dep|x-snc-rustbladius-vault-page|intake-loader.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: '67c0c48f3055def2be1113bba736c61f'
                    }
                    'aiux-page-widget|x-snc-rustbladius-home-page': {
                        table: 'sys_aix_widget'
                        id: '817122354d941ba7d76989a24e48296f'
                    }
                    'aiux-page-widget|x-snc-rustbladius-list-page': {
                        table: 'sys_aix_widget'
                        id: '8aded0e6d6efe2bf3d63eb855a304f46'
                    }
                    'aiux-page-widget|x-snc-rustbladius-record-page': {
                        table: 'sys_aix_widget'
                        id: 'b19cfb8049f50ae7949ee831835b38a9'
                    }
                    'aiux-page-widget|x-snc-rustbladius-slate-page': {
                        table: 'sys_aix_widget'
                        id: 'd1fa9b7fe8f106fe4524ff148d046d8e'
                        deleted: true
                    }
                    'aiux-page-widget|x-snc-rustbladius-vault-page': {
                        table: 'sys_aix_widget'
                        id: '6f56489328053efbe879b444e0de33d0'
                    }
                    'aiux-page|x-snc-rustbladius-home-page': {
                        table: 'sys_aix_page'
                        id: '7d42f7f5eec691f5abb389b3cfe524fd'
                    }
                    'aiux-page|x-snc-rustbladius-list-page': {
                        table: 'sys_aix_page'
                        id: '95c68604fea0a9848dd332966c2a7b55'
                    }
                    'aiux-page|x-snc-rustbladius-record-page': {
                        table: 'sys_aix_page'
                        id: 'c718aa602d044d3889089c62363f1c75'
                    }
                    'aiux-page|x-snc-rustbladius-slate-page': {
                        table: 'sys_aix_page'
                        id: 'ddb9fb4c2fab8ca3e0aabf5ef1b6ff1d'
                        deleted: true
                    }
                    'aiux-page|x-snc-rustbladius-vault-page': {
                        table: 'sys_aix_page'
                        id: '4219effe7c39d6bfd111fb815f730096'
                    }
                    'aiux-project|x_snc_rustbladius': {
                        table: 'sys_aix_project'
                        id: '8e787d70b6880a87fde56bbffc856bf3'
                    }
                    'aiux-theme|rustbladius': {
                        table: 'sys_aix_theme'
                        id: 'b88bc426cbcfd3e28dea0dc69384babb'
                    }
                    'aiux-widget|x-snc-rustbladius-intake-widget': {
                        table: 'sys_aix_widget'
                        id: '11b2438e9f42522940dcafc71c9c6520'
                        deleted: true
                    }
                    bom_json: {
                        table: 'sys_module'
                        id: '20d4cafaa4274eab86941a92124fb38b'
                    }
                    package_json: {
                        table: 'sys_module'
                        id: '8dc103d0e3514578bbee328a30804473'
                    }
                    'rule-acme-service-token': {
                        table: 'x_snc_rustbladius_rule'
                        id: 'bed97c83cb8849e8a4c2a3e78fde1d2f'
                    }
                    'rule-har-session-header': {
                        table: 'x_snc_rustbladius_rule'
                        id: '5dfb9483835a4352a0791cf4bc930094'
                    }
                    'rustbladius-guide-public': {
                        table: 'sys_public'
                        id: '422992aa51b84b40b527d592fef258a0'
                    }
                    'rustbladius-rp-hide-staging-policy': {
                        table: 'catalog_ui_policy'
                        id: '34a44ca2f4cc4020b7e166b5294d5f2e'
                    }
                    'rustbladius-sp-embed-widget': {
                        table: 'sp_widget'
                        id: '86ffd6110f5147389f683244d61a8eaa'
                    }
                    'rustbladius-upload-log-content-item': {
                        table: 'sc_cat_item_content'
                        id: 'b59e5aa29e8b4ae8967d1ba20135ff53'
                        deleted: true
                    }
                    'rustbladius-upload-log-producer': {
                        table: 'sc_cat_item_producer'
                        id: '4c174664a8d041fca6423a3cc29541b1'
                    }
                }
                composite: [
                    {
                        table: 'sys_dictionary'
                        id: '000ecd289b874d03891590c1243ff3b0'
                        key: {
                            name: 'x_snc_rustbladius_rule'
                            element: 'category'
                        }
                    },
                    {
                        table: 'sys_dictionary'
                        id: '003158fe392243b896861626ba6805ff'
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'throughput_mb_s'
                        }
                    },
                    {
                        table: 'sys_choice_set'
                        id: '049ff7b166414b74ac79c8c97111a16b'
                        key: {
                            name: 'x_snc_rustbladius_rule'
                            element: 'category'
                        }
                    },
                    {
                        table: 'ua_table_licensing_config'
                        id: '0593de43c30f4c90a80ae26b26f262de'
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                        }
                    },
                    {
                        table: 'sys_documentation'
                        id: '092bcf542a3b4962acb1513cb2cbe10d'
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'policy_verdict'
                            language: 'en'
                        }
                    },
                    {
                        table: 'sys_dictionary'
                        id: '0a3ea51404d44c30830bd2ebe374095b'
                        key: {
                            name: 'x_snc_rustbladius_rule'
                            element: 'active'
                        }
                    },
                    {
                        table: 'item_option_new'
                        id: '0abb1dcba7814757935222ef5de4f998'
                        key: {
                            cat_item: '4c174664a8d041fca6423a3cc29541b1'
                            variable_set: 'NULL'
                            name: 'rust_bladius_gate'
                        }
                    },
                    {
                        table: 'sys_documentation'
                        id: '0ff114fc32d0401585682819e64229bf'
                        key: {
                            name: 'x_snc_rustbladius_rule'
                            element: 'NULL'
                            language: 'en'
                        }
                    },
                    {
                        table: 'sys_documentation'
                        id: '12479048a5324a468a9c7e0c227c663a'
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'sanitized_sha256'
                            language: 'en'
                        }
                    },
                    {
                        table: 'sys_documentation'
                        id: '12a3f77767524948ba0b3b85b1792069'
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'misconfig_count'
                            language: 'en'
                        }
                    },
                    {
                        table: 'sys_documentation'
                        id: '13c99742855a4e218ed9fea6239ccbcd'
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'verdict_reason'
                            language: 'en'
                        }
                    },
                    {
                        table: 'sys_documentation'
                        id: '16f4c44b3f0e412d8f28111f3864f394'
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'file_format'
                            language: 'en'
                        }
                    },
                    {
                        table: 'sys_documentation'
                        id: '1c1127fc97ac4664a8fb1e78c21cb090'
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'findings_summary'
                            language: 'en'
                        }
                    },
                    {
                        table: 'item_option_new'
                        id: '22bf24b677264f4ba475ff179e6dae67'
                        key: {
                            cat_item: '4c174664a8d041fca6423a3cc29541b1'
                            variable_set: 'NULL'
                            name: 'short_description'
                        }
                    },
                    {
                        table: 'sys_choice_set'
                        id: '279880bd378a4e5086fa04c4e7f0cac8'
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'policy_verdict'
                        }
                    },
                    {
                        table: 'sys_dictionary'
                        id: '27a2e0640a0f4e08937e9c67bcdab9d0'
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'engine_used'
                        }
                    },
                    {
                        table: 'sys_choice'
                        id: '2962b432bd0546c2bb5356bb7b87f290'
                        key: {
                            name: 'x_snc_rustbladius_rule'
                            element: 'category'
                            value: 'misconfig'
                            language: 'en'
                            dependent_value: 'NULL'
                        }
                    },
                    {
                        table: 'sys_choice'
                        id: '2b15729b5c654dfeafc6f45cc0c5a5b8'
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'policy_verdict'
                            value: 'PASS'
                            language: 'en'
                            dependent_value: 'NULL'
                        }
                    },
                    {
                        table: 'sys_dictionary'
                        id: '2bd262b191db47cba73c7b20d61d32b5'
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'policy_verdict'
                        }
                    },
                    {
                        table: 'sys_dictionary'
                        id: '2e2ade40ac0d4cd4939a3740e0a68c0f'
                        key: {
                            name: 'x_snc_rustbladius_rule'
                            element: 'rule_code'
                        }
                    },
                    {
                        table: 'sys_dictionary'
                        id: '318e0fd3762c479d98222d0743d50dab'
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'e2ee_attachment'
                        }
                    },
                    {
                        table: 'sys_dictionary'
                        id: '33136dc2c05f491ea3d68bdb2286027d'
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'sanitized_attachment'
                        }
                    },
                    {
                        table: 'sys_dictionary'
                        id: '3ae3c9731c8e4783aad6dac088bb2883'
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'e2ee_sealed'
                        }
                    },
                    {
                        table: 'sys_documentation'
                        id: '3bb46493f61d4192a2230f125c2080f1'
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'throughput_mb_s'
                            language: 'en'
                        }
                    },
                    {
                        table: 'sys_documentation'
                        id: '3e5ecfba5e3a42b6b047a5da808d30da'
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'e2ee_attachment'
                            language: 'en'
                        }
                    },
                    {
                        table: 'sys_documentation'
                        id: '4ae1b9b8b09e4189a94d55505796811f'
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'task'
                            language: 'en'
                        }
                    },
                    {
                        table: 'sys_dictionary'
                        id: '5256a5eaba724aafa564112d98c06b80'
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'raw_sha256'
                        }
                    },
                    {
                        table: 'sys_dictionary'
                        id: '5288711053724b5cbe239c16b1818128'
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'verdict_reason'
                        }
                    },
                    {
                        table: 'sys_dictionary'
                        id: '576d4408f74e4cbb90b7d8289337112f'
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'secret_count'
                        }
                    },
                    {
                        table: 'sys_documentation'
                        id: '588a9efc56d14d31a6475e311a7e9d4b'
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'e2ee_sealed'
                            language: 'en'
                        }
                    },
                    {
                        table: 'sys_documentation'
                        id: '58e4a84692d34a71bc874e219d721fcb'
                        key: {
                            name: 'x_snc_rustbladius_rule'
                            element: 'rule_code'
                            language: 'en'
                        }
                    },
                    {
                        table: 'sn_glider_source_artifact_m2m'
                        id: '59c040ba2a284c479f5ea4730bd0764f'
                        key: {
                            application_file: '8e787d70b6880a87fde56bbffc856bf3'
                            source_artifact: '86d287f4f58041e0a708a61a73da2a6d'
                        }
                    },
                    {
                        table: 'sys_documentation'
                        id: '5bc025f1a5004bb6b6a006654d972c61'
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'sanitized_attachment'
                            language: 'en'
                        }
                    },
                    {
                        table: 'sys_documentation'
                        id: '5c1bd9008af14a35890d77d32c5a0c02'
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'intake_id'
                            language: 'en'
                        }
                    },
                    {
                        table: 'sys_documentation'
                        id: '602763392ba243779edd285c94fd81e9'
                        deleted: true
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'target_record_sys_id'
                            language: 'en'
                        }
                    },
                    {
                        table: 'sys_documentation'
                        id: '61a22a550bdc4608aff2fab0a9bc7bd9'
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'sanitized_bytes'
                            language: 'en'
                        }
                    },
                    {
                        table: 'item_option_new'
                        id: '65023ac34a714be7953fbb0e3cf0156e'
                        key: {
                            cat_item: '4c174664a8d041fca6423a3cc29541b1'
                            variable_set: 'NULL'
                            name: 'sanitized_log_text'
                        }
                    },
                    {
                        table: 'sys_documentation'
                        id: '6596d4c7ca6947af9a9d571d7004a430'
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'raw_bytes'
                            language: 'en'
                        }
                    },
                    {
                        table: 'sys_dictionary'
                        id: '678c8b6aa9df4f8b8d6170bd18c55982'
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'sanitized_bytes'
                        }
                    },
                    {
                        table: 'sys_db_object'
                        id: '68b72e8af0154945a6db7f90ed87629e'
                        key: {
                            name: 'x_snc_rustbladius_rule'
                        }
                    },
                    {
                        table: 'sys_dictionary'
                        id: '6cfb4c95d73f440daaa1d6640a8dd018'
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'raw_bytes'
                        }
                    },
                    {
                        table: 'sys_documentation'
                        id: '6e05c579ae724885bace27f57b121f4c'
                        deleted: true
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'e2ee_envelope'
                            language: 'en'
                        }
                    },
                    {
                        table: 'sys_ui_page'
                        id: '6f07fffb111a4a528dcd783fcb8095a6'
                        key: {
                            endpoint: 'x_snc_rustbladius_guide.do'
                        }
                    },
                    {
                        table: 'sys_documentation'
                        id: '70410f66d4f2426f857f1f252f1a3591'
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'engine_used'
                            language: 'en'
                        }
                    },
                    {
                        table: 'item_option_new'
                        id: '7195a39ffe7042e49ddf2dcb871fc130'
                        key: {
                            cat_item: '4c174664a8d041fca6423a3cc29541b1'
                            variable_set: 'NULL'
                            name: 'intake_meta_json'
                        }
                    },
                    {
                        table: 'sys_choice'
                        id: '77673f61e8d6410dafcba27c5d374f11'
                        key: {
                            name: 'x_snc_rustbladius_rule'
                            element: 'category'
                            value: 'secret'
                            language: 'en'
                            dependent_value: 'NULL'
                        }
                    },
                    {
                        table: 'sys_documentation'
                        id: '799771c141334b21a66e5f4d65e0e849'
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'secret_count'
                            language: 'en'
                        }
                    },
                    {
                        table: 'sys_dictionary'
                        id: '7d9f6af768c841469b9e8a01deef67ea'
                        deleted: true
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'target_record_number'
                        }
                    },
                    {
                        table: 'sys_dictionary'
                        id: '7dfb220531154241b9e6eac6f4c55394'
                        key: {
                            name: 'x_snc_rustbladius_rule'
                            element: 'name'
                        }
                    },
                    {
                        table: 'sn_glider_source_artifact'
                        id: '86d287f4f58041e0a708a61a73da2a6d'
                        key: {
                            name: 'aiux-source 8e787d70b6880a87fde56bbffc856bf3'
                        }
                    },
                    {
                        table: 'sys_dictionary'
                        id: '899a89d7c09c4dafb161cb0c137486f9'
                        key: {
                            name: 'x_snc_rustbladius_rule'
                            element: 'replacement'
                        }
                    },
                    {
                        table: 'sys_dictionary'
                        id: '8ac85f0bc95547e78283a76d570fac81'
                        deleted: true
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'e2ee_envelope'
                        }
                    },
                    {
                        table: 'sys_documentation'
                        id: '93490f71e60847879657f09cdbe132b4'
                        key: {
                            name: 'x_snc_rustbladius_rule'
                            element: 'active'
                            language: 'en'
                        }
                    },
                    {
                        table: 'sys_dictionary'
                        id: '9574b2a6ae804cce9b95353558768811'
                        deleted: true
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'target_table'
                        }
                    },
                    {
                        table: 'sys_documentation'
                        id: '9aa8e57e6d364da8b6a43e3283b85d44'
                        deleted: true
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'target_table'
                            language: 'en'
                        }
                    },
                    {
                        table: 'sys_documentation'
                        id: '9c5a9a383d384ad2ab0f0c135d6b6cc3'
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'NULL'
                            language: 'en'
                        }
                    },
                    {
                        table: 'catalog_ui_policy_action'
                        id: '9dbdea6ee6234bb3ac3093d8c3cfeb67'
                        key: {
                            ui_policy: '34a44ca2f4cc4020b7e166b5294d5f2e'
                            catalog_variable: 'IO:intake_meta_json'
                        }
                    },
                    {
                        table: 'sys_choice'
                        id: '9f3d055e35ae43188d948e6f6b5083fa'
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'policy_verdict'
                            value: 'WARN'
                            language: 'en'
                            dependent_value: 'NULL'
                        }
                    },
                    {
                        table: 'sys_dictionary'
                        id: 'a5d34c08ad1b4f4e8fd4cc26ced809b8'
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'NULL'
                        }
                    },
                    {
                        table: 'sys_dictionary'
                        id: 'a6735f6f967f45519695ec55afdd2136'
                        key: {
                            name: 'x_snc_rustbladius_rule'
                            element: 'NULL'
                        }
                    },
                    {
                        table: 'sys_documentation'
                        id: 'b9a15491f9044ec59d65f8afa1cf72e2'
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'scan_ms'
                            language: 'en'
                        }
                    },
                    {
                        table: 'sys_documentation'
                        id: 'bef1bd66e20146ad9e08df75d45443ba'
                        key: {
                            name: 'x_snc_rustbladius_rule'
                            element: 'description'
                            language: 'en'
                        }
                    },
                    {
                        table: 'sys_choice'
                        id: 'c71630cb3f5345b299cfe3df539e3183'
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'policy_verdict'
                            value: 'FAIL'
                            language: 'en'
                            dependent_value: 'NULL'
                        }
                    },
                    {
                        table: 'sys_documentation'
                        id: 'c84a12b2cc1645e2a27c6304b82fb3d5'
                        key: {
                            name: 'x_snc_rustbladius_rule'
                            element: 'pattern'
                            language: 'en'
                        }
                    },
                    {
                        table: 'sys_documentation'
                        id: 'c9e192ede2c141259d5f0e0b72403b01'
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'tokenized_identities'
                            language: 'en'
                        }
                    },
                    {
                        table: 'sys_dictionary'
                        id: 'ca989d14a89e444f8e7169870a0bae14'
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'tokenized_identities'
                        }
                    },
                    {
                        table: 'sys_documentation'
                        id: 'cead36402a56420fba1825a3d7b9faa7'
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'file_name'
                            language: 'en'
                        }
                    },
                    {
                        table: 'sys_documentation'
                        id: 'd81f9168d9e7483bae79e057bf820dd4'
                        key: {
                            name: 'x_snc_rustbladius_rule'
                            element: 'name'
                            language: 'en'
                        }
                    },
                    {
                        table: 'sys_documentation'
                        id: 'd8e431ff9b5b4cd28e66e46e2e27ccd7'
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'raw_sha256'
                            language: 'en'
                        }
                    },
                    {
                        table: 'sys_documentation'
                        id: 'd9ab21b622bc434ebbc8163118c033cd'
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'total_findings'
                            language: 'en'
                        }
                    },
                    {
                        table: 'sys_dictionary'
                        id: 'da594bdd78b0495fa1db4bd663c19d36'
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'intake_id'
                        }
                    },
                    {
                        table: 'sys_documentation'
                        id: 'db1d055cf9a945dba42e6d92a28d6263'
                        deleted: true
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'target_record_number'
                            language: 'en'
                        }
                    },
                    {
                        table: 'sys_dictionary'
                        id: 'df13a1136b8c41fd8950b09ec7cadef3'
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'findings_summary'
                        }
                    },
                    {
                        table: 'sys_dictionary'
                        id: 'e0068368dda54afab8fcb7c6f2dc94c1'
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'scan_ms'
                        }
                    },
                    {
                        table: 'sys_dictionary'
                        id: 'e3f2060ba0d346f197225b0b5618f95e'
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'sanitized_sha256'
                        }
                    },
                    {
                        table: 'sys_dictionary'
                        id: 'e5581315f6f64d679490c9af36ff6c24'
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'pii_count'
                        }
                    },
                    {
                        table: 'sys_dictionary'
                        id: 'e63555a3df56488e99d9ef670145863f'
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'file_name'
                        }
                    },
                    {
                        table: 'sys_dictionary'
                        id: 'e6d0d97736724d9fa1ebce57f0be6025'
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'task'
                        }
                    },
                    {
                        table: 'sys_db_object'
                        id: 'e86ed1df8c9841b8bd060f1af42fcdd2'
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                        }
                    },
                    {
                        table: 'ua_table_licensing_config'
                        id: 'e8d0633d4de44aa09ed45d4ab2a6d6f4'
                        key: {
                            name: 'x_snc_rustbladius_rule'
                        }
                    },
                    {
                        table: 'sys_dictionary'
                        id: 'ec2b5f0bad794f75aa39cc0b2adb7ce9'
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'total_findings'
                        }
                    },
                    {
                        table: 'sys_documentation'
                        id: 'ec5147bf271547f9a20cf8e1d0e6c80e'
                        key: {
                            name: 'x_snc_rustbladius_rule'
                            element: 'category'
                            language: 'en'
                        }
                    },
                    {
                        table: 'sys_dictionary'
                        id: 'ec98c68652234a50b8f2c4e5ad29ead1'
                        deleted: true
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'target_record_sys_id'
                        }
                    },
                    {
                        table: 'sys_dictionary'
                        id: 'ee0d8a5120cc44c38a2e9793168c485c'
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'file_format'
                        }
                    },
                    {
                        table: 'sys_documentation'
                        id: 'efa7f797d5af450089b3cab8570a4ed5'
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'pii_count'
                            language: 'en'
                        }
                    },
                    {
                        table: 'sys_dictionary'
                        id: 'f2418ce76cdc463caff7eda78c989bd5'
                        key: {
                            name: 'x_snc_rustbladius_intake_log'
                            element: 'misconfig_count'
                        }
                    },
                    {
                        table: 'sys_dictionary'
                        id: 'f90af611ccf747228fdc1a00c4e01a76'
                        key: {
                            name: 'x_snc_rustbladius_rule'
                            element: 'description'
                        }
                    },
                    {
                        table: 'sys_documentation'
                        id: 'fa23908f42fd45398bf0f3de65da0ad0'
                        key: {
                            name: 'x_snc_rustbladius_rule'
                            element: 'replacement'
                            language: 'en'
                        }
                    },
                    {
                        table: 'sys_dictionary'
                        id: 'fc36faaf7eea4ee08e68f1abe8ca54fe'
                        key: {
                            name: 'x_snc_rustbladius_rule'
                            element: 'pattern'
                        }
                    },
                    {
                        table: 'sys_choice'
                        id: 'fd3fab3fa87b4f0ab936fa29d25dc028'
                        key: {
                            name: 'x_snc_rustbladius_rule'
                            element: 'category'
                            value: 'pii'
                            language: 'en'
                            dependent_value: 'NULL'
                        }
                    },
                    {
                        table: 'catalog_ui_policy_action'
                        id: 'ff7050d79f88424eb606fbf5fbb6f6c2'
                        key: {
                            ui_policy: '34a44ca2f4cc4020b7e166b5294d5f2e'
                            catalog_variable: 'IO:sanitized_log_text'
                        }
                    },
                ]
            }
        }
    }
}
