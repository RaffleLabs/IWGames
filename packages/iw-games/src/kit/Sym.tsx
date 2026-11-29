import { symbolArt } from '../art/symbols';

/** A symbol from the art library, or an operator's image, as an accessible inline SVG. */
export function Sym({
  id,
  imageUrl,
  label,
  hidden,
}: {
  id: string;
  imageUrl?: string;
  label?: string;
  hidden?: boolean;
}) {
  const art = symbolArt(id);
  const a11y = hidden ? { 'aria-hidden': true } : { role: 'img', 'aria-label': label ?? art.label };
  if (imageUrl) {
    return (
      <svg className="iw-sym" viewBox="0 0 100 100" {...a11y}>
        <image
          href={imageUrl}
          x="6"
          y="6"
          width="88"
          height="88"
          preserveAspectRatio="xMidYMid slice"
          clipPath="inset(0 round 14px)"
        />
      </svg>
    );
  }
  return (
    <svg className="iw-sym" viewBox="0 0 100 100" {...a11y} dangerouslySetInnerHTML={{ __html: art.svg }} />
  );
}

const icons = {
  trophy:
    'M7 4h10v3a5 5 0 0 1-4 4.9V15h3v3H8v-3h3v-3.1A5 5 0 0 1 7 7V4Zm-4 1h3v2a6 6 0 0 0 .3 1.9A3.5 3.5 0 0 1 3 5.5V5Zm15 0h3v.5a3.5 3.5 0 0 1-3.3 3.4A6 6 0 0 0 18 7V5ZM7 20h10v1H7v-1Z',
  miss: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 2a7 7 0 1 1 0 14 7 7 0 0 1 0-14Zm-4 6h8v2H8v-2Z',
  soundOn:
    'M4 9v6h4l5 4V5L8 9H4Zm11.5 3a4 4 0 0 0-2-3.5v7a4 4 0 0 0 2-3.5Zm-2-8.3v2.1a7 7 0 0 1 0 12.4v2.1a9 9 0 0 0 0-16.6Z',
  soundOff:
    'M4 9v6h4l5 4V5L8 9H4Zm17.3-.3-1.4-1.4L17 10.2l-2.9-2.9-1.4 1.4 2.9 2.9-2.9 2.9 1.4 1.4 2.9-2.9 2.9 2.9 1.4-1.4-2.9-2.9 2.9-2.9Z',
} as const;

export function Icon({ name }: { name: keyof typeof icons }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <path d={icons[name]} />
    </svg>
  );
}
