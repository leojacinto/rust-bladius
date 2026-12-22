import {html, css, isServer} from 'lit';
import {customElement} from 'lit/decorators.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import '@servicenow/aiux/aiux-components-list';
import {i18n} from '@servicenow/aiux/aiux-services/src/i18n.js';
import {setDocumentTitle} from '../../../utils/document-title.js';

function tableFromUrl() {
  if (isServer || typeof window === 'undefined') return '';
  const m = window.location.pathname.match(/\/list\/([^/?#]+)/);
  return m ? decodeURIComponent(m[1]) : '';
}

@customElement('x-snc-rustbladius-list-page')
export default class ListPage extends AIUXElement {
  static properties = {
    table: {type: String},
    basePath: {type: String}
  };

  static styles = css`
    :host {
      display: contents;
    }
  `;

  static loader(ctx) {
    return {
      table: ctx?.params?.table || 'x_snc_rustbladius_intake_log',
      basePath: ctx?.basePath || ''
    };
  }

  _resolvedTable() {
    return (
      this.table ||
      this.loaderData?.table ||
      tableFromUrl() ||
      'x_snc_rustbladius_intake_log'
    );
  }

  firstUpdated() {
    if (isServer) return;
    setDocumentTitle(`${i18n.getMessage('Rust Bladius')}: ${this._resolvedTable()}`);
  }

  _onRowClick(ev) {
    const sysId = ev.detail?.sys_id || ev.detail?.sysId;
    if (sysId && typeof this.navigate === 'function') {
      this.navigate(`/record/${this._resolvedTable()}/${sysId}`);
    }
  }

  render() {
    const tableName = this._resolvedTable();
    return html`
      <aiux-list-connected
        table=${tableName}
        @aiux-list-connected:row-clicked=${this._onRowClick}
      ></aiux-list-connected>
    `;
  }
}
