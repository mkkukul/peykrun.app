/** Titles from YouTube oEmbed on 11 Dec 2026. Instagram oEmbed returned no title, so that item stays a neutral label. */
export interface VideoKart {
  id: string;
  baslik: string;
  kaynak: "YouTube" | "Instagram";
  url: string;
  embed: string | null;
  thumb: string | null;
}

export const VIDEOLAR: VideoKart[] = [
  {
    id: "lbCZMrakm2Q",
    baslik: "Ultra maraton duayenleri Kemal Kukul ve Faruk Kar ile ultra sohbet | Asla Durma Vlog 422",
    kaynak: "YouTube",
    url: "https://youtu.be/lbCZMrakm2Q",
    embed: "https://www.youtube-nocookie.com/embed/lbCZMrakm2Q",
    thumb: "https://i.ytimg.com/vi/lbCZMrakm2Q/hqdefault.jpg",
  },
  {
    id: "O0L5SjOjKKU",
    baslik: "Kemal Kukul ile Sümela Ultra Canlı Yayını",
    kaynak: "YouTube",
    url: "https://www.youtube.com/live/O0L5SjOjKKU",
    embed: "https://www.youtube-nocookie.com/embed/O0L5SjOjKKU",
    thumb: "https://i.ytimg.com/vi/O0L5SjOjKKU/hqdefault.jpg",
  },
  {
    id: "k8qWuBzccHw",
    baslik: "Kemal Kukul'dan ultra tavsiyeler ve Ödül töreni | Asla Durma Vlog385",
    kaynak: "YouTube",
    url: "https://youtu.be/k8qWuBzccHw",
    embed: "https://www.youtube-nocookie.com/embed/k8qWuBzccHw",
    thumb: "https://i.ytimg.com/vi/k8qWuBzccHw/hqdefault.jpg",
  },
  {
    id: "m8WFz0Qa0yc",
    baslik: "UTMB’de kürsü yapan ilk  Türk koşucu KEMAL KUKUL",
    kaynak: "YouTube",
    url: "https://youtu.be/m8WFz0Qa0yc",
    embed: "https://www.youtube-nocookie.com/embed/m8WFz0Qa0yc",
    thumb: "https://i.ytimg.com/vi/m8WFz0Qa0yc/hqdefault.jpg",
  },
  {
    id: "CU2CzcUJEey",
    baslik: "Instagram videosu",
    kaynak: "Instagram",
    url: "https://www.instagram.com/reels/CU2CzcUJEey/",
    embed: null,
    thumb: null,
  },
];
