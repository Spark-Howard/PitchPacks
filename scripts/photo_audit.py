"""Resume Wikimedia candidate searches without treating results as approvals."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys
import time
import unicodedata
from urllib.error import HTTPError, URLError
from urllib.parse import unquote, urlencode
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
AGENT = "PitchPacksPhotoAudit/1.0 (local football card archive; non-commercial Wikimedia photo attribution audit)"
IMAGE = re.compile(r"\.(?:jpe?g|png|webp|tiff?)$", re.I)
EDITIONS = {"en", "es", "fr", "de", "pt", "ru", "it", "nl", "ja", "zh", "ar", "ko", "sv", "no"}
API = {
    "wiki": "https://en.wikipedia.org/w/api.php",
    "commons": "https://commons.wikimedia.org/w/api.php",
    "data": "https://www.wikidata.org/w/api.php",
}
SNAPSHOT = """
import { PLAYERS } from './src/players.js';
import { archiveRows } from './src/archive-data.js';
import { archivePhotos } from './src/archive-photos.js';
import { PHOTO_CREDITS } from './src/photos.js';
const wiki = new Map(archiveRows.map(row => [row[0], row.at(-1)]));
console.log(JSON.stringify(PLAYERS.map(p => ({
  id:p.id, athlete:p.athlete, name:p.name, latin:p.latin, team:p.country, teamCode:p.teamCode,
  tournament:p.event.includes('世界杯'), year:p.year, event:p.event,
  women:p.event.includes('女足'), wiki:wiki.get(p.id) ?? p.latin.replaceAll(' ', '_'),
  previous:p.archive ? archivePhotos[p.id] : PHOTO_CREDITS[p.id] ?? PHOTO_CREDITS[p.athlete],
  matchPhoto:p.matchPhoto, moment:!!p.moment, reviewed:p.event.includes('世界杯') ? p.photo : undefined
}))));
"""


def read_json(path, default=None):
    return json.loads(path.read_text()) if path.exists() else default


def write_json(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_suffix('.tmp')
    temporary.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n')
    temporary.replace(path)


def cards_in_project():
    result = subprocess.run(['node', '--input-type=module', '-e', SNAPSHOT],
                            cwd=ROOT, check=True, capture_output=True, text=True)
    return json.loads(result.stdout)


def key(title):
    return unicodedata.normalize('NFC', unquote(title).replace('_', ' ')).strip().casefold()


def batches(items, size):
    for index in range(0, len(items), size):
        yield items[index:index + size]


class Wikimedia:
    def __init__(self, directory):
        self.directory = directory

    def query(self, endpoint, **params):
        params = {'format': 'json', 'formatversion': 2, 'maxlag': 5, **params}
        url = (API.get(endpoint, endpoint)) + '?' + urlencode(params)
        path = self.directory / (hashlib.sha256(url.encode()).hexdigest() + '.json')
        saved = read_json(path)
        if saved is not None:
            return saved

        for attempt in range(3):
            try:
                with urlopen(Request(url, headers={'User-Agent': AGENT}), timeout=18) as response:
                    result = json.load(response)
                if result.get('error', {}).get('code') == 'maxlag':
                    raise RuntimeError('MediaWiki server lag')
                if result.get('error'):
                    raise ValueError(str(result['error']))
                write_json(path, result)
                time.sleep(.25)
                return result
            except HTTPError as error:
                if error.code not in (429, 500, 502, 503, 504):
                    raise
                retry_after = error.headers.get('Retry-After', '')
                delay = int(retry_after) if retry_after.isdecimal() else 3 * (attempt + 1)
                print(f'HTTP {error.code} from {endpoint}, delaying {delay}s', file=sys.stderr, flush=True)
                if delay > 60:
                    raise RuntimeError(f'Resume after {delay}s') from error
                time.sleep(delay)
            except (TimeoutError, URLError, RuntimeError):
                time.sleep(2 * (attempt + 1))

        raise RuntimeError(f'{endpoint} unavailable after retries')


def normalized_pages(result):
    pages = {key(page['title']): page for page in result.get('pages', [])}
    for item in reversed(result.get('normalized', []) + result.get('redirects', [])):
        target = pages.get(key(item['to']))
        if target is not None:
            pages[key(item['from'])] = target
    return pages


def file_name(title):
    return 'File:' + title.removeprefix('File:').replace('_', ' ')


def profile_from(page):
    image = page.get('pageimage', '')
    return {
        'state': 'wiki-checked' if page and 'missing' not in page else 'no-profile',
        'qid': page.get('pageprops', {}).get('wikibase_item'),
        'alternates': {link['lang']: link['title'] for link in page.get('langlinks', [])
                       if link['lang'] in EDITIONS and 'title' in link},
        'files': [file_name(image)] if IMAGE.search(image) else [],
    }


def merge_profile(ledger, cid, page):
    candidate = profile_from(page)
    existing = ledger.get(cid, {})
    if candidate['state'] != 'wiki-checked' and existing.get('state') == 'wiki-checked':
        return
    candidate['files'] = list(dict.fromkeys(existing.get('files', []) + candidate['files']))
    candidate['alternates'] = {**existing.get('alternates', {}), **candidate['alternates']}
    candidate['qid'] = candidate['qid'] or existing.get('qid')
    ledger[cid] = candidate


def roster_profiles(client, cards, directory):
    ledger_path = directory / 'profiles.json'
    ledger = read_json(ledger_path, {})
    progress_path = directory / 'roster-index.json'
    progress = read_json(progress_path, {})
    pending = {}
    for card in cards:
        if card['tournament'] and card['wiki'] != 'not available':
            pending.setdefault(key(card['wiki']), []).append(card['id'])
    editions = sorted({(c['year'], c['women']) for c in cards if c['tournament']}, reverse=True)
    for year, women in editions:
        category = f"Category:{year} FIFA {'Women’s ' if women else ''}World Cup players".replace('’', "'")
        if category in progress:
            continue
        continuation = {}
        try:
            while True:
                result = client.query('wiki', action='query', generator='categorymembers',
                                      gcmtitle=category, gcmtype='page', gcmlimit=500,
                                      prop='pageprops',
                                      ppprop='wikibase_item', **continuation)
                for page in result.get('query', {}).get('pages', []):
                    for cid in pending.get(key(page['title']), []):
                        if ledger.get(cid, {}).get('state') not in ('wiki-checked', 'roster-indexed'):
                            coverage = profile_from(page)
                            coverage['state'] = 'roster-indexed'
                            ledger[cid] = coverage
                continuation = result.get('continue', {})
                if not continuation:
                    break
        except (RuntimeError, HTTPError, ValueError) as error:
            write_json(ledger_path, ledger)
            print(f'Roster categories paused: {error}', flush=True)
            return
        progress[category] = True
        write_json(ledger_path, ledger)
        write_json(progress_path, progress)
        print(f'{year} {"women" if women else "men"} roster categories: {len(ledger)}/{len(cards)} cards logged',
              flush=True)


def wiki_scan(client, cards, ledger_path, limit):
    ledger = read_json(ledger_path, {})
    ordered = sorted(cards, key=lambda c: (
        ledger.get(c['id'], {}).get('state') == 'roster-indexed',
        not bool(c.get('previous')), not c['moment'], -int(c['year'][:4]), c['id'],
    ))
    pending = []
    for card in ordered:
        if ledger.get(card['id'], {}).get('state') in ('wiki-checked', 'no-profile'):
            continue
        if card['wiki'] == 'not available':
            ledger[card['id']] = {'state': 'no-profile', 'files': []}
            continue
        pending.append(card)
    if limit:
        pending = pending[:limit]
    for number, batch in enumerate(batches(pending, 48), 1):
        try:
            result = client.query('wiki', action='query', prop='pageimages|pageprops|langlinks',
                                  piprop='name', pilicense='free', ppprop='wikibase_item', lllimit=100,
                                  redirects=1, titles='|'.join(unquote(c['wiki']).replace('_', ' ') for c in batch))
            pages = normalized_pages(result['query'])
        except (RuntimeError, HTTPError, ValueError) as error:
            for card in batch:
                ledger.setdefault(card['id'], {'state': 'source-unavailable', 'files': []})
            write_json(ledger_path, ledger)
            print(f'Paused after {len(ledger)} records: {error}', file=sys.stderr, flush=True)
            return
        for card in batch:
            merge_profile(ledger, card['id'], pages.get(key(card['wiki']), {}))
        write_json(ledger_path, ledger)
        if number % 8 == 0 or number * 48 >= len(pending):
            print(f'Player profiles checked: {len(ledger)}/{len(cards)}', flush=True)


def object_metadata(client, titles, path):
    saved = read_json(path, {})
    pending = [title for title in titles if key(title) not in saved]
    for batch in batches(pending, 40):
        result = client.query('commons', action='query', prop='imageinfo', redirects=1,
                              iiprop='url|extmetadata|sha1', iiextmetadatalanguage='en',
                              iiextmetadatafilter='Artist|Attribution|Credit|LicenseShortName|LicenseUrl|ImageDescription|DateTimeOriginal|Categories|UsageTerms',
                              titles='|'.join(batch))
        pages = normalized_pages(result['query'])
        for title in batch:
            info = pages.get(key(title), {}).get('imageinfo', [])
            saved[key(title)] = info[0] if info else None
        write_json(path, saved)
    return saved


def get_candidates(client, cards, directory, limit):
    ledger = read_json(directory / 'profiles.json', {})
    rankings = sorted(cards, key=lambda row: (not bool(row.get('previous')), not row['moment'], -int(row['year'][:4])))
    expanded = read_json(directory / 'expanded.json', {})
    subjects = list(dict.fromkeys(ledger.get(c['id'], {}).get('qid') for c in rankings
                                  if c['id'] not in expanded and c['tournament']))
    if limit:
        subjects = subjects[:limit]
    cards_by_qid = {}
    for card in cards:
        qid = ledger.get(card['id'], {}).get('qid')
        if qid:
            cards_by_qid.setdefault(qid, []).append(card)
    for batch in batches([q for q in subjects if q], 50):
        result = client.query('data', action='wbgetentities', ids='|'.join(batch), props='claims')
        for qid in batch:
            statements = result.get('entities', {}).get(qid, {}).get('claims', {}).get('P18', [])
            files = [file_name(s['mainsnak']['datavalue']['value']) for s in statements
                     if s.get('rank') != 'deprecated' and 'datavalue' in s['mainsnak']]
            for card in cards_by_qid[qid]:
                expanded[card['id']] = files
        write_json(directory / 'expanded.json', expanded)
    filenames = []
    for card in rankings:
        existing = (card.get('previous') or {}).get('title')
        options = ledger.get(card['id'], {}).get('files', []) + expanded.get(card['id'], [])
        if existing:
            options = [file_name(existing), *options]
        filenames.extend(name for name in options if IMAGE.search(name))
    titles = list(dict.fromkeys(filenames))
    if limit:
        titles = titles[:limit]
    result = object_metadata(client, titles, directory / 'files.json')
    print(f'Commons candidate files checked: {len(result)}', flush=True)


def edition_candidates(client, cards, directory):
    groups = read_json(directory / 'editions.json', {})
    years = sorted({c['year'] for c in cards if c['tournament']}, reverse=True)
    categories = [f'Category:Group photographs of national association football teams in {year}' for year in years]
    summary = client.query('commons', action='query', prop='categoryinfo', titles='|'.join(categories))
    index = normalized_pages(summary.get('query', {}))
    for year in years:
        if year in groups:
            continue
        category = f'Category:Group photographs of national association football teams in {year}'
        if not index.get(key(category), {}).get('categoryinfo', {}).get('files', 0):
            groups[year] = []
            write_json(directory / 'editions.json', groups)
            continue
        candidates = []
        continuation = {}
        try:
            while True:
                result = client.query('commons', action='query', list='categorymembers',
                                      cmtitle=category, cmtype='file', cmlimit=100, **continuation)
                candidates.extend(p['title'] for p in result['query']['categorymembers'] if IMAGE.search(p['title']))
                continuation = result.get('continue', {})
                if not continuation:
                    break
        except (RuntimeError, HTTPError, ValueError) as error:
            print(f'Edition {year} group-photo index paused: {error}', file=sys.stderr, flush=True)
            return
        groups[year] = candidates
        write_json(directory / 'editions.json', groups)
        print(f'{year}: {len(candidates)} group-photo candidates', flush=True)


def priority_files(client, cards, directory):
    names = [file_name(c['previous']['title']) for c in cards if c['tournament'] and c.get('previous')]
    names += read_json(directory / 'selected-files.json', [])
    for titles in read_json(directory / 'editions.json', {}).values():
        names += [t for t in titles if re.search(r'world.?cup|weltmeisterschaft|copa (?:do mundo|mundial)|wc20', t, re.I)]
    profiles = read_json(directory / 'profiles.json', {})
    alternates = read_json(directory / 'alternates.json', {})
    expanded = read_json(directory / 'expanded.json', {})
    for card in cards:
        options = profiles.get(card['id'], {}).get('files', []) + alternates.get(card['id'], []) + expanded.get(card['id'], [])
        for name in options:
            if card['year'] in name and re.search(r'world.?cup|weltmeisterschaft|copa (?:do mundo|mundial)|wc20', name, re.I):
                names.append(name)
    documents = object_metadata(client, list(dict.fromkeys(names)), directory / 'files.json')
    print(f'Commons candidate files checked: {len(documents)}', flush=True)


def localized_candidates(client, cards, directory, limit):
    path = directory / 'alternates.json'
    profiles = read_json(directory / 'profiles.json', {})
    found = read_json(path, {})
    candidates = sorted(cards, key=lambda c: (not bool(c.get('previous')), not c['moment'], -int(c['year'][:4])))
    pairs = {}
    for card in candidates:
        alternates = profiles.get(card['id'], {}).get('alternates', {})
        languages = [lang for lang in EDITIONS if lang != 'en' and lang in alternates]
        if card['tournament'] and languages and card['id'] not in found:
            lang = min(languages)
            pairs.setdefault(lang, []).append((card['id'], alternates[lang]))
            if limit and sum(map(len, pairs.values())) >= limit:
                break
    for lang, entries in sorted(pairs.items()):
        for batch in batches(entries, 48):
            result = client.query(f'https://{lang}.wikipedia.org/w/api.php', action='query',
                                  prop='pageimages', piprop='name', pilicense='free', redirects=1,
                                  titles='|'.join(title for _, title in batch))
            pages = normalized_pages(result.get('query', {}))
            for cid, title in batch:
                image = pages.get(key(title), {}).get('pageimage', '')
                found[cid] = [file_name(image)] if IMAGE.search(image) else []
            write_json(path, found)
    print(f'Alternative-language profiles checked: {len(found)}', flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('stage', choices=['profiles', 'rosters', 'metadata', 'editions', 'priority-files', 'localized'])
    parser.add_argument('--work-dir', type=Path, required=True)
    parser.add_argument('--limit', type=int, default=0)
    args = parser.parse_args()
    cards = cards_in_project()
    client = Wikimedia(args.work_dir / 'http-cache')
    if args.stage == 'profiles':
        wiki_scan(client, cards, args.work_dir / 'profiles.json', args.limit)
    elif args.stage == 'rosters':
        roster_profiles(client, cards, args.work_dir)
    elif args.stage == 'metadata':
        get_candidates(client, cards, args.work_dir, args.limit)
    elif args.stage == 'editions':
        edition_candidates(client, cards, args.work_dir)
    elif args.stage == 'localized':
        localized_candidates(client, cards, args.work_dir, args.limit)
    else:
        priority_files(client, cards, args.work_dir)


if __name__ == '__main__':
    main()
