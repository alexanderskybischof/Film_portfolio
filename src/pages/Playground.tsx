import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import SiteFooter from '../components/SiteFooter';
import WriteOn from '../components/WriteOn';
import { playgroundTools } from '../data/playground';
import { getText } from '../data/work';
import { useLanguage } from '../i18n';

const Playground: React.FC = () => {
  const { language } = useLanguage();
  const location = useLocation();
  const ja = language === 'ja';

  return (
    <main className="page page--work">
      <div className="page-content page-content--work page-content--archive">
        <div className="project-detail__header playground-header work-fade visible">
          {/* The title, the line under it and each tool's name write themselves on in turn. */}
          <WriteOn as="h1" className="playground-title" text={ja ? 'プレイグラウンド' : 'Playground'} delay={0.15} step={0.07} />
          <WriteOn
            as="p"
            className="playground-intro"
            text={ja ? 'これまで手がけたサイドプロジェクト。自由に使ってください！' : "Side projects I've worked on, feel free to use!"}
            delay={0.9}
            step={0.03}
          />
        </div>

        {/* Each tool floats on the page with its preview (a GIF of the tool in action), with its
            name handwritten on the left and an arrow pointing at it. */}
        <section className="playground-stage">
          {playgroundTools.map((tool, index) => (
            <Link
              key={tool.slug}
              to={`/playground/${tool.slug}`}
              state={{ backgroundLocation: location }}
              className={`playground-emblem${tool.status === 'coming-soon' ? ' playground-emblem--soon' : ''}`}
              style={{ '--float-delay': `${index * -1.3}s` } as React.CSSProperties}
            >
              <span className="playground-emblem__note">
                <WriteOn className="playground-emblem__label" text={getText(tool.title, language)} delay={2.4 + index * 0.6} step={0.05} />
                {tool.status === 'coming-soon' && (
                  <span className="playground-emblem__status">{ja ? '近日公開' : 'Coming Soon'}</span>
                )}
                {/* Starts under the name, curves down, then runs straight right into the preview. */}
                <svg className="playground-emblem__arrow" viewBox="0 0 110 60" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M12 4 C 10 34, 38 48, 102 48" />
                  <path d="M90 40 L 103 48 L 90 56" />
                </svg>
              </span>
              <span className="playground-emblem__float">
                {tool.media?.type === 'video' ? (
                  <video className="playground-emblem__media" src={tool.media.src} muted playsInline autoPlay loop aria-label={getText(tool.media.alt, language)} />
                ) : tool.media ? (
                  <img className="playground-emblem__media" src={tool.media.src} alt={getText(tool.media.alt, language)} draggable={false} />
                ) : (
                  <span className="playground-emblem__media playground-emblem__media--empty" aria-hidden="true" />
                )}
              </span>
            </Link>
          ))}
        </section>

        <SiteFooter />
      </div>
    </main>
  );
};

export default Playground;
