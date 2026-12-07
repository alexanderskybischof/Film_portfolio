import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import SiteFooter from '../components/SiteFooter';
import ArchiveSection from '../components/ArchiveSection';
import WorkCardTile from '../components/WorkCardTile';
import { selectedWorks } from '../data/work';
import { useLanguage } from '../i18n';
import { revealOnIntersect } from '../utils/revealOnIntersect';

const Work: React.FC = () => {
  const { language } = useLanguage();
  const { hash } = useLocation();

  useEffect(() => {
    import('./ProjectDetail');
  }, []);

  useEffect(() => {
    return revealOnIntersect(document.querySelectorAll('.work-card, .work-fade'), { threshold: 0.1 });
  }, []);

  // /work#archive (e.g. "Back to Archive" on a project page) jumps straight to the Archive section.
  useEffect(() => {
    if (hash === '#archive') {
      document.getElementById('archive')?.scrollIntoView();
    }
  }, [hash]);

  return (
    <main className="page page--work">
      <div className="page-content page-content--work">
        <h1 className="visually-hidden">{language === 'ja' ? '主な作品' : 'Selected Works'}</h1>

        {/* Staggered layout: I and III in the left column, II and IV in the right one (pushed down).
            On phones the columns collapse and `order` keeps the cards in number order. */}
        <section className="selected-works">
          {[0, 1].map((column) => (
            <div key={column} className={`selected-works__column selected-works__column--${column ? 'right' : 'left'}`}>
              {selectedWorks.map((card, index) =>
                index % 2 === column ? (
                  <WorkCardTile
                    key={card.key}
                    card={card}
                    index={index}
                    className={`selected-works__item selected-works__item--${index + 1}`}
                    style={{ order: index }}
                  />
                ) : null,
              )}
            </div>
          ))}
        </section>

        <ArchiveSection />

        <SiteFooter />
      </div>
    </main>
  );
};

export default Work;
