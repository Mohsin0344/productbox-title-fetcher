'use strict';

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * results: Array<{ address: string, title: string | null }>
 * A null title means the site could not be reached / parsed.
 */
function renderTitles(results) {
  const items = results
    .map(({ address, title }) => {
      const label = title === null ? 'NO RESPONSE' : `"${escapeHtml(title)}"`;
      return `       <li> ${escapeHtml(address)} - ${label} </li>`;
    })
    .join('\n');

  return `<html>
<head></head>
<body>

    <h1> Following are the titles of given websites: </h1>

    <ul>
${items}
    </ul>
</body>
</html>
`;
}

module.exports = { renderTitles, escapeHtml };
