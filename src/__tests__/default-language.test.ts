import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { expect, test } from 'vitest';
import { contextDetail } from 'src/components/ContextPicker';
import { formatTime } from 'src/components/MediaRangeSelector/MediaRangeSelector.utils';

const ROOT = 'src/components';
/** Words of a French interface that are not English words too. */
const FRENCH =
  /\b(aucune?|avec|autres?|ajouter|annuler|avant|appliquer|cette|choisi\w+|effacer|envoyer|erreur|est|fermer|fichiers?|impossible de|joindre|lire|lecture du|modifier la|nous|pas|pinceau|pour|retirer|supprimer|tout|une|valider|votre|vous)\b|[àâçèêëîïôùûœ]/i;

const texts = (file: string): string[] => {
  const found: string[] = [];
  const visit = (node: ts.Node) => {
    if (
      ts.isStringLiteralLike(node) ||
      ts.isTemplateHead(node) ||
      ts.isTemplateMiddleOrTemplateTail(node) ||
      ts.isJsxText(node)
    )
      found.push(node.text);
    ts.forEachChild(node, visit);
  };
  visit(
    ts.createSourceFile(
      file,
      readFileSync(file, 'utf8'),
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX
    )
  );
  return found;
};

test('the components write English by default', () => {
  const files = readdirSync(ROOT, { recursive: true, encoding: 'utf8' }).filter(
    (file) => /\.tsx?$/.test(file) && !/examples|\.data\.ts$/.test(file)
  );
  expect(files.length).toBeGreaterThan(100);
  expect(
    files.flatMap((file) =>
      texts(join(ROOT, file))
        .filter((text) => FRENCH.test(text))
        .map((text) => `${file}: ${text}`)
    )
  ).toEqual([]);
});

test('times are written with a decimal point', () => {
  expect(formatTime(4.25)).toBe('4.3 s');
  expect(formatTime(62.5)).toBe('1:02.5');
  expect(
    contextDetail({
      id: 'cut',
      kind: 'audio',
      label: 'Cut',
      range: { start: 1, end: 2.5 },
    })
  ).toBe('1.0 s to 2.5 s');
});
