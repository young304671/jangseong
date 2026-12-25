// Local file update only. No SQL, environment changes, deployment or Google writes.
import { writeFile } from 'node:fs/promises';
import { parseHolidayPage, holidaySourceUrl, holidayPublicationUrl, isPublishedHolidayYear } from '../server/holiday-source.js';
import { holidaySnapshots } from '../holiday-data.js';
const years = process.argv.slice(2).map(Number);
if (!years.length || years.some(year => !Number.isInteger(year) || year < 2021 || year > 2100)) throw new Error('Pass the official calendar years to snapshot');
const snapshots = { ...holidaySnapshots };
for (const year of years) {
  const response = await fetch(holidaySourceUrl(year), { signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error('Official calendar download failed');
  const publication = await fetch(holidayPublicationUrl(year), { signal: AbortSignal.timeout(10000) });
  const published = publication.ok && isPublishedHolidayYear(await publication.text(), year);
  snapshots[year] = { ...parseHolidayPage(await response.text(), year), published, publicationSource: holidayPublicationUrl(year), retrievedAt: new Date().toISOString() };
  console.log(`Validated ${year}: ${snapshots[year].holidays.length} holiday dates`);
}
await writeFile(new URL('../holiday-data.js', import.meta.url), `// KASI public calendar data. Generated locally; no database or environment changes.\nexport const holidaySnapshots = ${JSON.stringify(snapshots, null, 2)};\n`);
