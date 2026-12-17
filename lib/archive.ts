export type TimelineItem = { date: string; title: string; text: string };
export type Person = {
  name: string;
  years: string;
  role: string;
  bio: string;
  img?: string;
  imgAlt?: string;
  credit?: string;
};
export type Artifact = {
  name: string;
  year: string;
  desc: string;
  img?: string;
  imgAlt?: string;
  credit?: string;
  imgFit?: "contain";
};

export const TIMELINE: TimelineItem[] = [
  { date: "1930.12.30", title: "龙冈战斗", text: "缴获“半部电台”，只剩收报机" },
  { date: "1931.01", title: "宁都小布", text: "红军第一支无线电队成立，王诤任队长" },
  { date: "1931.11.07", title: "瑞金", text: "红色中华通讯社（红中社）成立" },
  { date: "1931.12.14", title: "宁都起义", text: "带来八部电台和大批通信器材" },
  { date: "1934.10", title: "长征出发", text: "电台拆开背上，走一路发一路" },
  { date: "1940.12.30", title: "延安", text: "延安新华广播电台开始播音（XNCR）" },
  { date: "1948.12.30", title: "上海", text: "李白被捕——《永不消逝的电波》原型" },
  { date: "1949.10.01", title: "开国大典", text: "北京新华广播电台实况广播" },
  { date: "1987.11", title: "广州", text: "全国第一个蜂窝移动电话网开通" },
  { date: "1994.04.20", title: "接入互联网", text: "一条 64K 国际专线，中国实现全功能连接" },
  { date: "2019.06", title: "5G 商用", text: "工信部发放 5G 商用牌照" },
  { date: "2020.06.23", title: "北斗三号", text: "最后一颗全球组网卫星发射成功，星座建成" }
];

export const PEOPLE: Person[] = [
  {
    name: "王诤", years: "1909—1978",
    role: "红军第一支无线电队队长",
    bio: "龙冈战斗后被俘参加红军，1931 年任红军第一支无线电队队长。1955 年被授予中将军衔。",
    img: "/archive/wang-zheng-medal.webp",
    imgAlt: "王诤二等红星奖章",
    credit: "图：王诤二等红星奖章 · Huanokinhejo / CC BY-SA 4.0"
  },
  {
    name: "李白", years: "1910—1949",
    role: "秘密电台报务员 · 《永不消逝的电波》原型",
    bio: "在上海从事秘密电台工作。1948 年 12 月被捕，1949 年 5 月 7 日就义。",
    img: "/archive/li-bai-house.webp",
    imgAlt: "李白烈士故居",
    credit: "图：李白烈士故居 · Fayhoo / CC BY-SA 3.0"
  },
  {
    name: "赵博生", years: "1897—1933",
    role: "宁都起义领导人之一",
    bio: "1931 年与董振堂一起领导宁都起义。起义后任红五军团参谋长，1933 年在战斗中牺牲。",
    img: "/archive/zhao-bosheng.webp",
    imgAlt: "赵博生肖像",
    credit: "图：赵博生肖像 · 公有领域"
  },
  {
    name: "董振堂", years: "1895—1937",
    role: "宁都起义领导人之一",
    bio: "宁都起义后任红五军团军团长。1937 年在甘肃高台牺牲。"
  }
];

export const ARTIFACTS: Artifact[] = [
  {
    name: "半部电台", year: "1930 · 龙冈",
    desc: "只剩收报机。红军用它第一次听到了外界的电波——只能收，不能发。",
    img: "/archive/half-radio.webp",
    imgAlt: "红军在龙冈战斗中缴获的收报机（红一军第一部电台）",
    credit: "图：红一军第一部电台 · Antolavoasio / CC BY-SA 4.0"
  },
  {
    name: "摩尔斯电键", year: "通信兵的“笔”",
    desc: "滴滴答答就是它的字迹。三个点、三个划、三个点，就是 SOS。",
    img: "/archive/telegraph-key.webp",
    imgAlt: "老式摩尔斯电报键",
    credit: "图：电报键 · Museums Victoria / CC BY 4.0"
  },
  {
    name: "手摇发电机", year: "长征路上",
    desc: "电台的电源。行军时人背，停下时人摇——人歇，机不歇。",
    img: "/archive/hand-generator.webp",
    imgAlt: "淮海战役总前委使用的通信器材和手摇发电机",
    credit: "图：淮海战役总前委通信器材与手摇发电机 · Huanokinhejo / CC BY-SA 4.0"
  },
  {
    name: "红中社电讯", year: "1931 · 瑞金",
    desc: "红色中华通讯社用电台把苏区的消息发向全国，是新华社的前身。",
    img: "/archive/red-chinese.webp",
    imgAlt: "《红色中华》创刊号（1931 年 12 月）",
    credit: "图：《红色中华》创刊号 · 公有领域"
  },
  {
    name: "延安新华广播电台", year: "1940 · 延安",
    desc: "呼号 XNCR。红色电波第一次有了声音，穿过封锁线传向全国。"
  },
  {
    name: "“大哥大”", year: "1987 · 广州",
    desc: "砖头大的模拟移动电话。1987 年 11 月，广州开通全国第一个蜂窝移动通信网。",
    img: "/archive/dynatac.webp",
    imgAlt: "Motorola DynaTAC 8000X 手机",
    credit: "图：Motorola DynaTAC 8000X · Redrum0486 / CC BY-SA 3.0",
    imgFit: "contain"
  },
  {
    name: "调制解调器（“猫”）", year: "拨号上网年代",
    desc: "把电话线里的声音翻译成电脑懂的数字。1994 年 4 月 20 日，一条 64K 国际专线把中国接进互联网；后来，“猫”的叫声成了许多人上网的记忆。",
    img: "/archive/modem.webp",
    imgAlt: "56K 调制解调器（Trust 56K Modem）",
    credit: "图：Analog Modem 56K · Wikimedia Commons"
  },
  {
    name: "长征三号乙", year: "2020 · 北斗三号",
    desc: "北斗三号的组网卫星，都是它送上天的。2020 年 6 月 23 日，长征三号乙在西昌把北斗三号最后一颗全球组网卫星送入太空。",
    img: "/archive/longmarch3b.webp",
    imgAlt: "长征三号乙运载火箭夜间发射",
    credit: "图：The Launch of Long March 3B Rocket · Wikimedia Commons"
  }
];
