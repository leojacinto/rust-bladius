import {html, css, isServer} from 'lit';
import {customElement} from 'lit/decorators.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import '@servicenow/aiux/aiux-components-record';
import {i18n} from '@servicenow/aiux/aiux-services/src/i18n.js';
import {setDocumentTitle} from '../../../../utils/document-title.js';

function recordParamsFromUrl() {
  if (isServer || typeof window === 'undefined') return {table: '', sysId: ''};
  const m = window.location.pathname.match(/\/record\/([^/?#]+)\/([^/?#]+)/);
  return m ? {table: decodeURIComponent(m[1]), sysId: decodeURIComponent(m[2])} : {table: '', sysId: ''};
}

@customElement('x-snc-rustbladius-record-page')
export default class RecordPage extends AIUXElement {
  static properties = {
    table: {type: String},
    sysId: {type: String}
  };

  static styles = css`
    :host {
      display: block;
      height: 100%;
    }
  `;

  static loader(ctx) {
    return {
      table: ctx?.params?.table || 'x_snc_rustbladius_intake_log',
      sysId: ctx?.params?.id || ''
    };
  }

  _resolvedParams() {
    const urlP = recordParamsFromUrl();
    return {
      table: this.table || this.loaderData?.table || urlP.table || 'x_snc_rustbladius_intake_log',
      sysId: this.sysId || this.loaderData?.sysId || urlP.sysId || ''
    };
  }

  firstUpdated() {
    if (isServer) return;
    const {table} = this._resolvedParams();
    setDocumentTitle(`${i18n.getMessage('Rust Bladius Record')}: ${table}`);
  }

  render() {
    const {table, sysId} = this._resolvedParams();
    return html`
      <aiux-record-connected
        table=${table}
        sys-id=${sysId}
        .onOpenRecord=${(tbl, id) => {
          if (typeof this.navigate === 'function') {
            this.navigate(`/record/${tbl}/${id}`);
          }
        }}
      ></aiux-record-connected>
    `;
  }
}
