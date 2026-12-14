import { tournamentPhotos, pendingPhotoReasons } from './reviewed-photos.js';

const reasons = {
  'wrong-edition': '原配图摄于其他赛事或年份，待补当届世界杯照片。',
  'license-unconfirmed': '找到赛事照片，待核实可复用许可。',
  'identity-unconfirmed': '找到当届照片，待核实球员身份或在合照中的位置。',
  'edition-unconfirmed': '找到人物照片，待核实是否摄于该届世界杯。',
  'metadata-unavailable': '找到候选图片，仍需核实原始图注和许可。',
  'no-profile': '暂未找到可确认身份的公开球员照片档案。',
  'no-profile-image': '已检查球员条目，暂未找到可进一步核实的图片。',
  'no-edition-image': '在已核查来源中暂未找到可用的当届照片。',
  'roster-indexed': '已核对该届名单，仍待查找球员照片。',
  'source-unavailable': '图源查询暂未完成。',
};

export function tournamentPhotoFor(id) {
  const photo = tournamentPhotos[id];
  return {
    photo,
    photoKey: photo?.key,
    photoPending: photo ? undefined : reasons[pendingPhotoReasons[id] ?? 'source-unavailable'],
  };
}
