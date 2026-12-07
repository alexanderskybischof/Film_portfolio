import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import WorkCardTile from './WorkCardTile';
import {
  archiveWorks,
  getText,
  getWorkCardHref,
  getWorkCardMedia,
  workCollections,
  type WorkCollection,
} from '../data/work';
import { useLanguage } from '../i18n';
import { responsiveImage } from '../utils/responsiveImage';

type Filter = 'all' | WorkCollection;
type View = 'grid' | 'list';

const PREVIEW_WIDTH = 320; // px, matches .archive-preview in App.css
const PREVIEW_GAP = 24; // px between the cursor and the preview

/* The Archive at the bottom of the Work tab: can be expanded / collapsed, filtered by
   collection, and shown as a grid of cards or as a list. In the list, hovering a row shows
   that project's image next to the cursor. */
const ArchiveSection: React.FC = () => {
  const { language } = useLanguage();
  // Starts collapsed, except when arriving via /work#archive ("Back to Archive"), which opens it.
  const location = useLocation();
  const { hash } = location;
  const [open, setOpen] = useState(hash === '#archive');

  useEffect(() => {
    if (hash === '#archive') setOpen(true);
  }, [hash]);
  const [view, setView] = useState<View>('grid');
  const [filter, setFilter] = useState<Filter>('all');
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const previewRef = useRef<HTMLDivElement>(null);

  const ja = language === 'ja';
  const cards = filter === 'all' ? archiveWorks : archiveWorks.filter((card) => card.collection === filter);
  // All / Commercial / Short / Event.
  const filters: Array<{ key: Filter; label: string }> = [
    { key: 'all', label: ja ? 'すべて' : 'All' },
    ...workCollections
      .filter((c) => c.key !== 'doc')
      .map((c) => ({ key: c.key, label: getText(c.label, language) })),
  ];

  // Move the preview with the cursor directly (no re-render), flipping it to the left of the
  // cursor near the right edge of the window.
  const movePreview = (event: React.MouseEvent) => {
    const el = previewRef.current;
    if (!el) return;
    const height = el.offsetHeight;
    const fitsRight = event.clientX + PREVIEW_GAP + PREVIEW_WIDTH < window.innerWidth - 8;
    const x = fitsRight ? event.clientX + PREVIEW_GAP : event.clientX - PREVIEW_GAP - PREVIEW_WIDTH;
    const y = Math.min(Math.max(event.clientY - height / 2, 8), window.innerHeight - height - 8);
    el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  };

  return (
    <section id="archive" className={`work-archive${open ? ' work-archive--open' : ''}`}>
      {/* The whole row (divider line included) toggles the Archive. Clicks on the filter and
          Grid / List buttons are ignored here. The button inside handles keyboard users. */}
      <div
        className="work-archive__header"
        onClick={(event) => {
          if ((event.target as HTMLElement).closest('.work-archive__controls')) return;
          setOpen((value) => !value);
        }}
      >
        <button
          type="button"
          className="work-archive__toggle"
          aria-expanded={open}
          aria-controls="work-archive-body"
        >
          <span className="work-archive__title">{ja ? 'アーカイブ' : 'Archive'}</span>
          <span className="work-archive__count">({archiveWorks.length})</span>
          <span className="work-archive__toggle-icon" aria-hidden="true" />
        </button>

        {open && (
          <div className="work-archive__controls">
            <div className="work-archive__tabs" role="group" aria-label={ja ? '絞り込み' : 'Filter'}>
              {filters.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  className={`work-archive__tab${filter === item.key ? ' is-active' : ''}`}
                  aria-pressed={filter === item.key}
                  onClick={() => setFilter(item.key)}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="work-archive__tabs work-archive__tabs--view" role="group" aria-label={ja ? '表示' : 'View'}>
              {(['grid', 'list'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  className={`work-archive__tab${view === mode ? ' is-active' : ''}`}
                  aria-pressed={view === mode}
                  onClick={() => setView(mode)}
                >
                  {mode === 'grid' ? (ja ? 'グリッド' : 'Grid') : ja ? 'リスト' : 'List'}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div id="work-archive-body" className="work-archive__body" hidden={!open}>
        {cards.length === 0 ? (
          <p className="work-archive__empty">{ja ? 'まだ作品はありません。' : 'Nothing here yet.'}</p>
        ) : view === 'grid' ? (
          <div className="archive-grid">
            {cards.map((card) => (
              <WorkCardTile key={card.key} card={card} className="visible" />
            ))}
          </div>
        ) : (
          <div className="archive-list" onMouseMove={movePreview} onMouseLeave={() => setHoveredKey(null)}>
            <div className="archive-list__row archive-list__row--head" aria-hidden="true">
              <span>{ja ? '番号' : 'No.'}</span>
              <span>{ja ? '作品' : 'Project'}</span>
              <span>{ja ? '種類' : 'Type'}</span>
              <span />
            </div>
            {cards.map((card, index) => {
              const href = getWorkCardHref(card);
              const client = getText(card.client, language);
              const cells = (
                <>
                  <span className="archive-list__no">{String(index + 1).padStart(2, '0')}</span>
                  <span className="archive-list__title">
                    {client && <span className="archive-list__client">{client}</span>}
                    {getText(card.title, language)}
                  </span>
                  <span className="archive-list__kind">{getText(card.kind, language)}</span>
                  <span className="archive-list__arrow" aria-hidden="true">↗</span>
                </>
              );
              return href ? (
                <Link
                  key={card.key}
                  to={href}
                  state={{ backgroundLocation: location }}
                  className="archive-list__row"
                  onMouseEnter={() => setHoveredKey(card.key)}
                  onFocus={() => setHoveredKey(null)}
                >
                  {cells}
                </Link>
              ) : (
                <div key={card.key} className="archive-list__row">
                  {cells}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Hover preview for the list: every image is mounted up front (so it shows instantly)
          and only the hovered one is visible. Hidden on touch screens via CSS. */}
      {open && view === 'list' && (
        <div
          ref={previewRef}
          className={`archive-preview${hoveredKey ? ' is-visible' : ''}`}
          aria-hidden="true"
        >
          {cards.map((card) => {
            const media = getWorkCardMedia(card);
            if (!media?.src) return null;
            const className = `archive-preview__media${hoveredKey === card.key ? ' is-active' : ''}`;
            return media.type === 'video' ? (
              <video key={card.key} className={className} src={media.src} muted playsInline autoPlay loop preload="metadata" />
            ) : (
              <img
                key={card.key}
                className={className}
                {...responsiveImage(media.src, '320px')}
                alt=""
                decoding="async"
                draggable={false}
                style={media.objectPosition ? { objectPosition: media.objectPosition } : undefined}
              />
            );
          })}
        </div>
      )}
    </section>
  );
};

export default ArchiveSection;
