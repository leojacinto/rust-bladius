import {isServer} from 'lit';

export function setDocumentTitle(title) {
  if (isServer) return;
  if (typeof document !== 'undefined' && title) {
    document.title = title;
  }
}
