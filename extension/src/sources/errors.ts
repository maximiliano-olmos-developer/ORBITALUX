export type SourceErrorKind = 'network' | 'timeout' | 'rate_limit' | 'http' | 'parse';
export class SourceError extends Error {
  constructor(public kind: SourceErrorKind, public status?: number) { super(`source ${kind}${status ? ` ${status}` : ''}`); }
}
