import { renderBrandHeader } from './layout';

/** Branded email header (logo + name). Kept as a named export for existing templates. */
export function renderEmailHeader(eyebrow: string = 'Fresh from our farm'): string {
  return renderBrandHeader(eyebrow);
}
