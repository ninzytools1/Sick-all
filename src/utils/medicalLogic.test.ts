import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ICD11_CHAPTERS,
  STARTER_DISEASES,
  STARTER_DRUGS,
  STARTER_INTERACTIONS,
} from '../data/starterDataset';
import {
  evaluateLocalInteractions,
  getDrugClassMeta,
  matchDiseasesBySymptoms,
  searchDiseases,
  searchDrugs,
  validateAndParseImportJson,
} from './medicalLogic';

test('starter dataset satisfies 26+2 ICD-11 chapters, >=15 diseases, >=20 drugs', () => {
  assert.equal(ICD11_CHAPTERS.length, 28);
  assert.ok(ICD11_CHAPTERS.some((c) => c.code === '01'));
  assert.ok(ICD11_CHAPTERS.some((c) => c.code === '26'));
  assert.ok(ICD11_CHAPTERS.some((c) => c.code === 'V'));
  assert.ok(ICD11_CHAPTERS.some((c) => c.code === 'X'));
  assert.ok(STARTER_DISEASES.length >= 15);
  assert.ok(STARTER_DRUGS.length >= 20);
  assert.ok(
    STARTER_DISEASES.every((d) => d.status_verifikasi === 'perlu_tinjauan_medis'),
  );
  assert.ok(
    STARTER_DRUGS.every((d) => d.status_verifikasi === 'perlu_tinjauan_medis'),
  );
});

test('searchDiseases matches by Indonesian name, ICD-11 code, and chapter filter', () => {
  const byName = searchDiseases(STARTER_DISEASES, 'demam berdarah');
  assert.equal(byName.length, 1);
  assert.equal(byName[0].icd11Code, '1D20');

  const byCode = searchDiseases(STARTER_DISEASES, '5A11');
  assert.equal(byCode.length, 1);
  assert.match(byCode[0].commonNameId, /Diabetes/i);

  const byChapter = searchDiseases(STARTER_DISEASES, '', '12');
  assert.ok(byChapter.length >= 2);
  assert.ok(byChapter.every((d) => d.chapterCode === '12'));
});

test('searchDrugs matches Indonesian brand names and drug classes', () => {
  const byBrand = searchDrugs(STARTER_DRUGS, 'Sanmol');
  assert.equal(byBrand.length, 1);
  assert.equal(byBrand[0].activeIngredient, 'Acetaminophen');

  const herbal = searchDrugs(STARTER_DRUGS, '', 'herbal_suplemen');
  assert.ok(herbal.length >= 3);
  assert.equal(getDrugClassMeta('obat_keras').shortBadge, 'K');
});

test('matchDiseasesBySymptoms ranks diseases with more matched symptoms higher', () => {
  const results = matchDiseasesBySymptoms(STARTER_DISEASES, [
    'Demam tinggi mendadak',
    'Nyeri belakang mata',
    'Ruam kulit / bintik merah',
  ]);
  assert.ok(results.length >= 1);
  assert.equal(results[0].disease.id, 'dis-dbd');
  assert.equal(results[0].matchCount, 3);
});

test('evaluateLocalInteractions detects severe Warfarin + Ibuprofen interaction', () => {
  const warfarin = STARTER_DRUGS.find((d) => d.id === 'drug-warfarin')!;
  const ibuprofen = STARTER_DRUGS.find((d) => d.id === 'drug-ibuprofen')!;
  const parasetamol = STARTER_DRUGS.find((d) => d.id === 'drug-parasetamol')!;

  const matches = evaluateLocalInteractions(
    [warfarin, ibuprofen, parasetamol],
    STARTER_INTERACTIONS,
  );
  assert.equal(matches.length, 2);
  assert.equal(matches[0].severity, 'Berat');
  assert.equal(matches[1].severity, 'Ringan');
});

test('validateAndParseImportJson validates valid and invalid JSON schemas', () => {
  const bad = validateAndParseImportJson('{ invalid json');
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.length > 0);

  const missingFields = validateAndParseImportJson(
    JSON.stringify({ diseases: [{ commonNameId: 'Test' }] }),
  );
  assert.equal(missingFields.valid, false);

  const valid = validateAndParseImportJson(
    JSON.stringify({
      localMappings: [
        {
          brandName: 'Panadol Extra',
          genericName: 'Parasetamol + Kafein',
          activeIngredient: 'Acetaminophen',
          drugClass: 'obat_bebas',
          kfaCode: 'KFA-92009999',
          bpomRegNo: 'DBL99999999',
        },
      ],
    }),
  );
  assert.equal(valid.valid, true);
  assert.equal(valid.localMappings.length, 1);
});
