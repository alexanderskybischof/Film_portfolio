import type { LocalizedText } from '../i18n';

/* Playground: free tools. Add a tool by adding an entry here; it gets a card on /playground
   and its own page at /playground/<slug>.
   - media: a still, GIF or animated WebP ({ type: 'image' }) or looping MP4 ({ type: 'video' }) for the card.
   - status 'coming-soon' shows a "Coming Soon" card that still opens the tool's page.
   - embedUrl: a web app to run right on the tool's page (shown in a frame).
   - externalUrl: where the tool lives on its own (another site, a download, a GitHub repo);
     the tool page shows an "Open in new tab" link to it. */

export type PlaygroundTool = {
  slug: string;
  title: LocalizedText;
  kind: LocalizedText;
  summary: LocalizedText;
  status: 'live' | 'coming-soon';
  media?: { src: string; alt: LocalizedText; type: 'image' | 'video' };
  embedUrl?: string;
  externalUrl?: string;
};

const localized = (en: string, ja: string): LocalizedText => ({ en, ja });

export const playgroundTools: PlaygroundTool[] = [
  {
    slug: 'photo-culling',
    title: localized('Photo Culler', 'Photo Culler'),
    kind: localized('Tool', 'ツール'),
    summary: localized(
      'Drop in a folder of burst photos. It groups similar shots, flags the obvious rejects (blurry, eyes closed, or clearly beaten by the rest of the burst) and suggests the best of each group. It all runs in your browser, so your photos never leave your computer.',
      '連写した写真のフォルダを入れるだけ。似たカットをグループにまとめ、ブレや目つぶり、明らかに劣るカットを検出して、各グループのベストを提案します。すべてブラウザ内で動作するので、写真が外部に送られることはありません。',
    ),
    status: 'live',
    // Made by scripts/make_photo_culler_webp.py from photos on the Stills page.
    media: {
      src: '/playground/photo-culler.webp',
      alt: localized('Photos being sorted into keeps and skips', '写真を残す・外すに仕分けている様子'),
      type: 'image',
    },
    embedUrl: 'https://kazumasaiinuma.github.io/DS340-Project/',
    externalUrl: 'https://kazumasaiinuma.github.io/DS340-Project/',
  },
];

export const getPlaygroundTool = (slug?: string) => playgroundTools.find((tool) => tool.slug === slug);
