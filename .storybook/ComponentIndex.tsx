import React, {useEffect, useState, type ReactElement} from 'react';

/** The sidebar sections that hold components, in the order of the sidebar. */
const SECTIONS = [
  'Foundations',
  'Actions',
  'Inputs',
  'Charts',
  'Feedback',
  'Display',
  'Media',
  'System',
];

type Entry = {id: string; title: string; type: string};

type Section = {name: string; pages: {id: string; name: string}[]};

function sections(entries: Entry[]): Section[] {
  return SECTIONS.map((name) => ({
    name,
    pages: entries
      .filter(
        (entry) => entry.type === 'docs' && entry.title.startsWith(`${name}/`),
      )
      .map((entry) => ({id: entry.id, name: entry.title.split('/')[1]})),
  })).filter((section) => section.pages.length > 0);
}

/**
 * Every component page, by section. The list is read from the index
 * Storybook builds, so a new component appears here without an edit.
 */
export function ComponentIndex(): ReactElement | null {
  const [index, setIndex] = useState<Section[]>([]);

  useEffect(() => {
    let mounted = true;

    fetch('./index.json')
      .then((response) => response.json())
      .then(({entries}: {entries: Record<string, Entry>}) => {
        if (mounted) setIndex(sections(Object.values(entries)));
      })
      // The page reads without the list; the sidebar has the same links.
      .catch(() => undefined);

    return () => {
      mounted = false;
    };
  }, []);

  if (index.length === 0) return null;

  return (
    <dl className="cpk-index sb-unstyled">
      {index.map((section) => (
        <React.Fragment key={section.name}>
          <dt>{section.name}</dt>
          <dd>
            {section.pages.map((page) => (
              <a href={`./?path=/docs/${page.id}`} key={page.id} target="_top">
                {page.name}
              </a>
            ))}
          </dd>
        </React.Fragment>
      ))}
    </dl>
  );
}
