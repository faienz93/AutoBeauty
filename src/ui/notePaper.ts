import { CSSProperties } from 'react';
import { colors } from '../types/Color';

const FOLD = '14px';
const FOLD_ON_THE_DIAGONAL = `calc(${FOLD} * 1.414)`;
// colors.warning with an opacity, in hexadecimal, over white.
const PAPER = `${colors.warning}24`;
const FOLDED_CORNER = `${colors.warning}73`;

/** Makes an Ionic item or card look like a sheet of paper with a folded corner. */
export const notePaper = {
  '--background': `linear-gradient(315deg, ${FOLDED_CORNER} ${FOLD_ON_THE_DIAGONAL}, ${PAPER} ${FOLD_ON_THE_DIAGONAL}), ${colors.white}`,
  clipPath: `polygon(0 0, 100% 0, 100% calc(100% - ${FOLD}), calc(100% - ${FOLD}) 100%, 0 100%)`,
  borderRadius: '4px',
} as CSSProperties;

/** For the element around the sheet: clip-path also cuts a box-shadow. */
export const notePaperShadow: CSSProperties = { filter: 'drop-shadow(0 4px 6px rgba(0, 0, 0, 0.35))' };

/** Cuts a text after some lines. */
export const firstLines = (lines: number): CSSProperties => ({
  display: '-webkit-box',
  WebkitLineClamp: lines,
  WebkitBoxOrient: 'vertical',
  overflow: 'hidden',
  whiteSpace: 'pre-wrap',
  overflowWrap: 'anywhere',
});
