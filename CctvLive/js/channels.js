// Sources from unusual-cpu/iptv-live-hub cctv-weishi.m3u8 (2026-12-18).
// Each channel has primary + backup sources; PC HLS checked for the primary.
var CHANNELS = [
  {
    "id": "cctv1",
    "name": "CCTV-1 综合",
    "url": "http://shangyan-livod-cdn.cmsrict.com/gitv_live/G_CCTV-1-HQ/G_CCTV-1-HQ.m3u8",
    "urls": [
      "http://shangyan-livod-cdn.cmsrict.com/gitv_live/G_CCTV-1-HQ/G_CCTV-1-HQ.m3u8",
      "http://183.223.157.33:9901/tsfile/live/0001_1.m3u8?key=txiptv&playlive=1&authid=0",
      "http://125.43.244.220:9901/tsfile/live/1005_1.m3u8?key=txiptv&playlive=1&authid=0"
    ],
    "sourceStatus": "3 源 / 自动切换"
  },
  {
    "id": "cctv2",
    "name": "CCTV-2 财经",
    "url": "http://221.13.234.184:9901/tsfile/live/0002_1.m3u8?key=txiptv&playlive=1&authid=0",
    "urls": [
      "http://221.13.234.184:9901/tsfile/live/0002_1.m3u8?key=txiptv&playlive=1&authid=0",
      "http://121.19.134.146:808/tsfile/live/0002_1.m3u8?key=txiptv&playlive=1&authid=0",
      "http://124.90.45.52:9901/tsfile/live/0002_1.m3u8?key=txiptv&playlive=1&authid=0"
    ],
    "sourceStatus": "3 源 / 自动切换"
  },
  {
    "id": "cctv3",
    "name": "CCTV-3 综艺",
    "url": "http://221.7.175.154:8445/tsfile/live/1002_1.m3u8?key=txiptv&playlive=1&authid=0",
    "urls": [
      "http://221.7.175.154:8445/tsfile/live/1002_1.m3u8?key=txiptv&playlive=1&authid=0",
      "http://112.27.145.212:9902/tsfile/live/1502_1.m3u8?key=txiptv&playlive=1&authid=0",
      "http://125.43.244.220:9901/tsfile/live/1009_1.m3u8?key=txiptv&playlive=1&authid=0"
    ],
    "sourceStatus": "3 源 / 自动切换"
  },
  {
    "id": "cctv4",
    "name": "CCTV-4 中文国际（亚）",
    "url": "http://221.13.234.184:9901/tsfile/live/0004_1.m3u8?key=txiptv&playlive=1&authid=0",
    "urls": [
      "http://221.13.234.184:9901/tsfile/live/0004_1.m3u8?key=txiptv&playlive=1&authid=0",
      "http://183.11.239.36:808/hls/77/index.m3u8",
      "http://shangyan-livod-cdn.cmsrict.com/gitv_live/G_CCTV-4-HQ/G_CCTV-4-HQ.m3u8"
    ],
    "sourceStatus": "3 源 / 自动切换"
  },
  {
    "id": "cctv5",
    "name": "CCTV-5 体育",
    "url": "http://218.13.170.98:9901/tsfile/live/0005_1.m3u8?key=txiptv&playlive=1&authid=0",
    "urls": [
      "http://218.13.170.98:9901/tsfile/live/0005_1.m3u8?key=txiptv&playlive=1&authid=0",
      "http://221.13.234.184:9901/tsfile/live/0005_1.m3u8?key=txiptv&playlive=1&authid=0",
      "http://shangyan-livod-cdn.cmsrict.com/gitv_live/G_CCTV-5-HQ/G_CCTV-5-HQ.m3u8"
    ],
    "sourceStatus": "3 源 / 自动切换"
  },
  {
    "id": "cctv5plus",
    "name": "CCTV-5+ 体育赛事",
    "url": "http://183.223.157.33:9901/tsfile/live/0018_1.m3u8?key=txiptv&playlive=1&authid=0",
    "urls": [
      "http://183.223.157.33:9901/tsfile/live/0018_1.m3u8?key=txiptv&playlive=1&authid=0",
      "http://121.19.134.146:808/tsfile/live/0018_1.m3u8?key=txiptv&playlive=1&authid=0",
      "http://61.136.172.236:9901/tsfile/live/0016_1.m3u8?key=txiptv&playlive=1&authid=0"
    ],
    "sourceStatus": "3 源 / 自动切换"
  },
  {
    "id": "cctv6",
    "name": "CCTV-6 电影",
    "url": "http://222.223.41.27:8888/hls/6/index.m3u8",
    "urls": [
      "http://222.223.41.27:8888/hls/6/index.m3u8",
      "http://120.198.95.220:9901/tsfile/live/1021_1.m3u8?key=txiptv&playlive=1&down=1",
      "http://1.197.250.91:9901/tsfile/live/0006_1.m3u8?key=txiptv&playlive=1&authid=0"
    ],
    "sourceStatus": "3 源 / 自动切换"
  },
  {
    "id": "cctv7",
    "name": "CCTV-7 国防军事",
    "url": "http://218.13.170.98:9901/tsfile/live/0007_1.m3u8?key=txiptv&playlive=1&authid=0",
    "urls": [
      "http://218.13.170.98:9901/tsfile/live/0007_1.m3u8?key=txiptv&playlive=1&authid=0",
      "http://221.13.234.184:9901/tsfile/live/0007_1.m3u8?key=txiptv&playlive=1&authid=0",
      "http://125.43.244.220:9901/tsfile/live/1006_1.m3u8?key=txiptv&playlive=1&authid=0"
    ],
    "sourceStatus": "3 源 / 自动切换"
  },
  {
    "id": "cctv8",
    "name": "CCTV-8 电视剧",
    "url": "http://221.13.234.184:9901/tsfile/live/0008_1.m3u8?key=txiptv&playlive=1&authid=0",
    "urls": [
      "http://221.13.234.184:9901/tsfile/live/0008_1.m3u8?key=txiptv&playlive=1&authid=0",
      "http://125.43.244.220:9901/tsfile/live/1007_1.m3u8?key=txiptv&playlive=1&authid=0",
      "http://120.198.95.220:9901/tsfile/live/1023_1.m3u8?key=txiptv&playlive=1&down=1"
    ],
    "sourceStatus": "3 源 / 自动切换"
  },
  {
    "id": "cctv9",
    "name": "CCTV-9 纪录",
    "url": "http://221.226.51.220:50081/newlive/live/hls/10/live.m3u8",
    "urls": [
      "http://221.226.51.220:50081/newlive/live/hls/10/live.m3u8",
      "http://125.43.244.220:9901/tsfile/live/1012_1.m3u8?key=txiptv&playlive=1&authid=0",
      "http://120.198.95.220:9901/tsfile/live/1024_1.m3u8?key=txiptv&playlive=1&down=1"
    ],
    "sourceStatus": "3 源 / 自动切换"
  },
  {
    "id": "cctv10",
    "name": "CCTV-10 科教",
    "url": "http://59.39.89.130:60901/tsfile/live/0010_1.m3u8?key=txiptv&playlive=1&authid=0",
    "urls": [
      "http://59.39.89.130:60901/tsfile/live/0010_1.m3u8?key=txiptv&playlive=1&authid=0",
      "http://115.48.160.226:9901/tsfile/live/0010_1.m3u8?key=txiptv&playlive=1&authid=0",
      "http://124.228.160.215:9901/tsfile/live/0010_1.m3u8?key=txiptv&playlive=1&authid=0"
    ],
    "sourceStatus": "3 源 / 自动切换"
  },
  {
    "id": "cctv11",
    "name": "CCTV-11 戏曲",
    "url": "http://125.43.244.220:9901/tsfile/live/1014_1.m3u8?key=txiptv&playlive=1&authid=0",
    "urls": [
      "http://125.43.244.220:9901/tsfile/live/1014_1.m3u8?key=txiptv&playlive=1&authid=0",
      "http://124.228.160.215:9901/tsfile/live/0011_2.m3u8?key=txiptv&playlive=1&authid=0",
      "http://121.19.134.146:808/tsfile/live/0011_1.m3u8?key=txiptv&playlive=1&authid=0"
    ],
    "sourceStatus": "3 源 / 自动切换"
  },
  {
    "id": "cctv12",
    "name": "CCTV-12 社会与法",
    "url": "http://59.39.89.130:60901/tsfile/live/0012_1.m3u8?key=txiptv&playlive=1&authid=0",
    "urls": [
      "http://59.39.89.130:60901/tsfile/live/0012_1.m3u8?key=txiptv&playlive=1&authid=0",
      "http://121.19.134.146:808/tsfile/live/0012_1.m3u8?key=txiptv&playlive=1&authid=0",
      "http://113.25.252.226:9901/tsfile/live/1016_1.m3u8?key=txiptv&playlive=1&authid=0"
    ],
    "sourceStatus": "3 源 / 自动切换"
  },
  {
    "id": "cctv13",
    "name": "CCTV-13 新闻",
    "url": "http://221.13.234.184:9901/tsfile/live/0013_1.m3u8?key=txiptv&playlive=1&authid=0",
    "urls": [
      "http://221.13.234.184:9901/tsfile/live/0013_1.m3u8?key=txiptv&playlive=1&authid=0",
      "http://59.39.89.130:60901/tsfile/live/0013_1.m3u8?key=txiptv&playlive=1&authid=0",
      "http://122.136.195.178:8085/hls/13/index.m3u8"
    ],
    "sourceStatus": "3 源 / 自动切换"
  },
  {
    "id": "cctv14",
    "name": "CCTV-14 少儿",
    "url": "http://112.123.243.37:50085/tsfile/live/0015_1.m3u8?key=txiptv&playlive=0&authid=0",
    "urls": [
      "http://112.123.243.37:50085/tsfile/live/0015_1.m3u8?key=txiptv&playlive=0&authid=0",
      "http://124.90.45.52:9901/tsfile/live/0014_1.m3u8?key=txiptv&playlive=1&authid=0",
      "http://114.241.110.52:85/tsfile/live/14/1014_1.m3u8?key=txiptv"
    ],
    "sourceStatus": "3 源 / 自动切换"
  }
];
var BUILD_LABEL = 'Livehub 3源';
