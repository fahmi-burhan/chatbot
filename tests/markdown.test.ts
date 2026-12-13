import { describe, expect, it } from 'vitest';
import { renderMarkdown } from '../client/src/markdown.ts';

describe('renderMarkdown', () => {
  it('menandai rujukan pasal dengan kelas ref', () => {
    expect(renderMarkdown('Lihat Pasal 7 dan pasal 14 ayat (2).')).toBe(
      '<p>Lihat <span class="ref">Pasal 7</span> dan <span class="ref">pasal 14 ayat (2)</span>.</p>',
    );
  });

  it('tetap meng-escape HTML sebelum menandai', () => {
    expect(renderMarkdown('<b>Pasal 3</b>')).toBe('<p>&lt;b&gt;<span class="ref">Pasal 3</span>&lt;/b&gt;</p>');
  });

  it('tidak menandai kata pasal tanpa nomor', () => {
    expect(renderMarkdown('Pasal-pasal di akad')).toBe('<p>Pasal-pasal di akad</p>');
  });
});
