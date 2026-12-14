"""Validate reviewed photos and publish the card manifest and full audit CSV."""
import argparse
import csv
import hashlib
import json
from pathlib import Path
import re
import shutil
from urllib.parse import urlparse
from PIL import Image
from photo_audit import ROOT, cards_in_project, file_name, key, read_json

GROUP = '合照'
INDIVIDUAL = '个人照'
PENDING = {
    'wrong-edition': '原配图摄于其他赛事或年份',
    'license-unconfirmed': '当届比赛照片的复用许可未确认',
    'identity-unconfirmed': '球员身份或合照位置未确认',
    'edition-unconfirmed': '候选照片的世界杯届次未确认',
    'metadata-unavailable': '候选原图的图注或许可暂未取到',
    'no-profile': '未定位到可确认身份的球员条目',
    'no-profile-image': '已查球员条目，暂未找到可核实的个人照片',
    'no-edition-image': '已核查候选，暂未找到可用的当届照片',
    'roster-indexed': '已核对该届名单，球员照片候选待查',
    'source-unavailable': '图源查询尚未完成或暂时不可用',
}
PROFILE_STATUS = {
    'wiki-checked': '已查球员条目',
    'roster-indexed': '已匹配当届名单条目',
    'no-profile': '未定位到球员条目',
    'source-unavailable': '查询中断待续跑',
}


def secure(url):
    return isinstance(url, str) and urlparse(url).scheme == 'https' and bool(urlparse(url).netloc)


def adequate_license(photo):
    license_name = photo.get('license', '')
    url = photo.get('licenseUrl', '')
    return bool(photo.get('artist', '').strip()) and secure(url) and (
        license_name == 'Public domain' or re.fullmatch(r'CC(?:0| BY(?:-SA)? [1-4]\.[05](?: [a-z]{2})?)', license_name)
    )


def file_hash(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def check_photo(card, photo, asset):
    label = card['id']
    if photo.get('year') != card['year'] or photo.get('women') is not card['women']:
        raise ValueError(f'{label}: the tournament edition does not match the card')
    if any(not secure(photo.get(field)) for field in ('url', 'evidence')) or not photo.get('context'):
        raise ValueError(f'{label}: missing provenance or edition evidence')
    if not adequate_license(photo):
        raise ValueError(f'{label}: photo reuse license/attribution not established')
    if photo.get('date') and (not re.fullmatch(r'\d{4}-\d{2}-\d{2}', photo['date']) or not photo['date'].startswith(card['year'])):
        raise ValueError(f'{label}: invalid photo date')
    if photo.get('kind') not in (GROUP, INDIVIDUAL) or bool(photo.get('groupPosition')) != (photo.get('kind') == GROUP):
        raise ValueError(f'{label}: missing photo type or group position')
    with Image.open(asset) as image:
        if image.format != 'WEBP' or min(image.size) < 90:
            raise ValueError(f'{label}: image format or dimensions are unsuitable')
        image.verify()


def search_status(card, decisions, profiles, files, expanded, alternatives, direct):
    cid = card['id']
    profile = profiles.get(cid, {})
    names = set(profile.get('files', [])) | set(expanded.get(cid, [])) | set(alternatives.get(cid, [])) | set(direct.get(cid, []))
    previous = card.get('previous')
    if previous:
        names.add(file_name(previous['title']))
    candidates = sorted(names)
    if cid in decisions:
        return decisions[cid], candidates
    if candidates:
        if not any(files.get(key(title)) for title in candidates):
            return 'metadata-unavailable', candidates
        return 'edition-unconfirmed', candidates
    if profile.get('state') == 'no-profile':
        return 'no-profile', candidates
    if profile.get('state') == 'wiki-checked':
        return 'no-profile-image', candidates
    if profile.get('state') == 'roster-indexed':
        return 'roster-indexed', candidates
    return 'source-unavailable', candidates


def main():
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('--work-dir', type=Path, required=True)
    args.add_argument('--report', type=Path, required=True)
    args.add_argument('--apply', action='store_true')
    parsed = args.parse_args()
    directory = parsed.work_dir
    reviews = read_json(directory / 'reviews.json', {})
    overrides = read_json(directory / 'decisions.json', {})
    profiles = read_json(directory / 'profiles.json', {})
    files = read_json(directory / 'files.json', {})
    expanded = read_json(directory / 'expanded.json', {})
    alternatives = read_json(directory / 'alternates.json', {})
    direct = read_json(directory / 'direct.json', {})
    editions = read_json(directory / 'editions.json', {})
    cards = cards_in_project()
    reviews = {**{card['id']: card['reviewed'] for card in cards if card.get('reviewed')}, **reviews}
    ids = {card['id'] for card in cards}
    if (reviews.keys() | overrides.keys()) - ids:
        raise ValueError('Review contains unknown card IDs')
    if set(overrides.values()) - PENDING.keys():
        raise ValueError('Unknown pending reason')
    accepted, pending, hashes, assets = {}, {}, {}, {}
    report = []
    for card in cards:
        cid = card['id']
        is_world_cup = card['tournament']
        candidates = []
        if not is_world_cup:
            photo = card.get('previous', {})
            status = '现有俱乐部卡照片' if photo else '待补照片'
            reason = '' if photo else '原卡暂无图片'
        elif cid in reviews:
            photo = reviews[cid].copy()
            asset = directory / 'approved-assets' / f'{cid}.webp'
            asset = asset if asset.is_file() else ROOT / 'assets' / 'players' / f'{cid}.webp'
            check_photo(card, photo, asset)
            digest = file_hash(asset)
            conflict = hashes.get(digest)
            if conflict and conflict != cid:
                raise ValueError(f'Identical artwork assigned to {conflict} and {cid}')
            hashes[digest] = cid
            photo['key'] = cid
            photo['sha256'] = digest
            accepted[cid] = photo
            assets[cid] = asset
            status, reason = photo['kind'], ''
        else:
            photo = {}
            code, candidates = search_status(card, overrides, profiles, files, expanded, alternatives, direct)
            pending[cid] = code
            status, reason = '待补照片', PENDING[code]
        report.append([
            cid, card['name'], card['latin'], card['team'], card['year'], card['event'],
            status, reason, photo.get('date', ''), photo.get('context', ''), photo.get('groupPosition', ''),
            photo.get('artist', ''), photo.get('license', ''), photo.get('licenseUrl', ''),
            photo.get('url', ''), photo.get('evidence', ''), card.get('matchPhoto') or '',
            PROFILE_STATUS.get(profiles.get(cid, {}).get('state'), '待查' if is_world_cup else ''),
            '已查' if card['year'] in editions else '',
            '已查' if cid in expanded else '', '已查' if cid in alternatives else '', ' | '.join(candidates),
        ])
    if parsed.apply:
        for cid, asset in assets.items():
            target = ROOT / 'assets' / 'players' / f'{cid}.webp'
            if asset.resolve() != target.resolve():
                shutil.copyfile(asset, target)
        serialized = '// Generated by scripts/publish_photo_audit.py from reviewed source records.\n'
        serialized += 'export const tournamentPhotos = ' + json.dumps(accepted, ensure_ascii=False, indent=2) + ';\n'
        serialized += 'export const pendingPhotoReasons = ' + json.dumps(pending, ensure_ascii=False, separators=(',', ':')) + ';\n'
        target = ROOT / 'src' / 'reviewed-photos.js'
        temporary = target.with_suffix('.tmp')
        temporary.write_text(serialized)
        temporary.replace(target)
    header = [
        '卡片 ID', '球员', '外文姓名', '代表队', '参赛年份或赛季', '赛事', '照片状态', '待补原因',
        '拍摄日期', '拍摄背景', '合照位置', '摄影署名', '许可', '许可链接', '照片原页', '核验依据',
        '外部比赛照片', '球员条目搜索状态', '届次合照索引', 'Wikidata P18', '其他语言条目', '候选文件',
    ]
    with parsed.report.open('w', encoding='utf-8-sig', newline='') as output:
        writer = csv.writer(output)
        writer.writerow(header)
        writer.writerows(report)
    print(f'{len(report)} audited; {len(accepted)} approved World Cup cards; {len(pending)} pending; {len(profiles)} profiles logged')


if __name__ == '__main__':
    main()
