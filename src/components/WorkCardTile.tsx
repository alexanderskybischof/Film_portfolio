import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { getText, getWorkCardHref, getWorkCardMedia, type WorkCard } from '../data/work';
import { useLanguage } from '../i18n';
import { responsiveImage } from '../utils/responsiveImage';

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

type Props = {
  card: WorkCard;
  /** Shows a roman numeral before the title (Selected Works). */
  index?: number;
  className?: string;
  style?: React.CSSProperties;
};

const WorkCardTile: React.FC<Props> = ({ card, index, className = '', style }) => {
  const { language } = useLanguage();
  const location = useLocation();
  const href = card.comingSoon ? undefined : getWorkCardHref(card);
  const media = card.comingSoon ? undefined : getWorkCardMedia(card);
  const title = getText(card.title, language);
  const client = getText(card.client, language);
  const altText = media ? getText(media.alt, language) : title;

  const body = (
    <>
      <div className="work-card__media">
        {!media?.src ? (
          <div className="work-card__placeholder">
            {card.comingSoon
              ? language === 'ja' ? '近日公開' : 'Coming Soon'
              : language === 'ja' ? '準備中' : 'Media Coming Soon'}
          </div>
        ) : media.type === 'video' ? (
          <video src={media.src} muted playsInline autoPlay loop preload="metadata" aria-label={altText} />
        ) : (
          <img
            {...responsiveImage(media.src, '(max-width: 700px) 100vw, 50vw')}
            alt={altText}
            loading="lazy"
            decoding="async"
            draggable={false}
            style={media.objectPosition ? { objectPosition: media.objectPosition } : undefined}
          />
        )}
      </div>
      <div className="work-card__caption">
        <span className="work-card__name">
          {index !== undefined && <span className="work-card__numeral">{ROMAN[index] ?? index + 1}</span>}
          {client && (
            <>
              <span className="work-card__client">{client}</span>
              <span className="work-card__divider" aria-hidden="true">|</span>
            </>
          )}
          <span className="work-card__title">{title}</span>
        </span>
        <span className="work-card__kind">{getText(card.kind, language)}</span>
      </div>
    </>
  );

  const classes = `work-card${card.comingSoon ? ' work-card--soon' : ''} ${className}`.trim();

  return href ? (
    // `backgroundLocation` keeps the current page visible behind the project pop-up.
    <Link to={href} state={{ backgroundLocation: location }} className={classes} style={style}>
      {body}
    </Link>
  ) : (
    <div className={classes} style={style}>
      {body}
    </div>
  );
};

export default WorkCardTile;
