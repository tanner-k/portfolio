import assert from 'node:assert/strict';
import { test } from 'node:test';
import { markdownWithBase } from '../src/lib/site-markdown.mjs';

const fixture = `
[Work](/work?sort=recent#projects)

![Cover](/images/cover.png?size=large)

<figure class="wide"><a href="/images/screenshot.png?size=full#detail"><img src="/images/screenshot.png" alt="Screenshot"></a><figcaption>Caption</figcaption></figure>

[External](https://other.example/work) [Protocol-relative](//static.example/assets.svg)
[Fragment](#section) [Query](?view=grid) [Relative](../about)

<a href="./other">Raw relative link</a>

<img src="//static.example/cover.png" alt="Remote cover">
`;

for (const base of ['/', '/preview', '/preview/']) {
  test(`Markdown applies the base ${base} to local paths`, async () => {
    const renderer = await markdownWithBase(base).createRenderer({ syntaxHighlight: false });
    const { code } = await renderer.render(fixture);
    const prefix = base.replace(/\/$/, '');

    assert.ok(code.includes(`href="${prefix}/work?sort=recent#projects"`));
    assert.ok(code.includes(`src="${prefix}/images/cover.png?size=large"`));
    assert.ok(code.includes(
      `<figure class="wide"><a href="${prefix}/images/screenshot.png?size=full#detail">` +
      `<img src="${prefix}/images/screenshot.png" alt="Screenshot"></a><figcaption>Caption</figcaption></figure>`
    ));
    for (const url of ['https://other.example/work', '//static.example/assets.svg', '#section', '?view=grid', '../about', './other']) {
      assert.ok(code.includes(`href="${url}"`));
    }
    assert.ok(code.includes('src="//static.example/cover.png"'));
  });
}

test('Markdown preserves table cells inside a focusable scroll group', async () => {
  const renderer = await markdownWithBase('/preview').createRenderer({ syntaxHighlight: false });
  const { code } = await renderer.render(`
| Source |
| --- |
| [Case study](/work/example) |
`);

  assert.ok(code.includes('<div class="paper-table" tabindex="0" role="group" aria-label="Data table"><table>'));
  assert.ok(code.includes('<th>Source</th>'));
  assert.ok(code.includes('<td><a href="/preview/work/example">Case study</a></td>'));
  assert.ok(code.includes('</table></div>'));
});
