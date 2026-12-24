// Fictional entries for local and GitHub Pages previews only. Player URLs are published MERACH exercise examples.
export type Copy = [string, string];
export interface Clip {
  id?: string;
  author?: string;
  heading: Copy;
  cover: string;
  video: string;
  metrics?: { likes?: number };
}
export type Entry = Clip & {id: string; likes: number};

export function sampleEntries(examples: Clip[]): Entry[] {
  const cdn = (file: string) =>
    'https://merachfit.com/cdn/shop/videos/c/vp/' + file.split('.')[0] + '/' + file + '.mp4?v=0';
  const sample = (id: string, author: string, heading: Copy, likes: number, video: string): Entry => ({
    id, author, heading, likes, video, cover: ['run','row','ride','walk'].includes(id) ? 'assets/ranking/rank-' + id + '.webp' : ''
  });
  return [
    sample('run','mia.moves',['下班后的第一公里','A mile after work'],1284,examples[1].video),
    sample('row','leo.row',['晨光里的划船机','Morning rows'],986,examples[2].video),
    sample('ride','anna.fit',['客厅骑行日记','Living room ride'],853,cdn('d1deb5b226064e7e80e15a24e65a3708.HD-1080p-2.5Mbps-85951559')),
    sample('walk','noah.walk',['午休快走','Lunch break walk'],716,cdn('5ec23aef17f24d88a32d790be32c5438.HD-1080p-7.2Mbps-84517941')),
    sample('hill','kai.ride',['周末爬坡挑战','Weekend climb'],692,cdn('a846309a16c84e5ba0ce938998de80b8.HD-1080p-2.5Mbps-85951558')),
    sample('sprint','zoe.row',['十分钟划船','Ten-minute row'],581,examples[3].video),
    sample('steps','nico.steps',['晚饭后散步','After-dinner walk'],462,cdn('da9e648feb174c38bad92a43d51ce2a0.HD-1080p-7.2Mbps-84517942')),
    sample('pace','lily.runs',['我的训练计划','Keeping pace'],395,examples[0].video)
  ];
}
