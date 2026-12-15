import { describe, expect, it } from 'vitest';
import type { ExamCatalogItem } from '../../types/exam';
import {
  classifyExamCategory,
  collectExistingGroupNames,
  extractTitleParts,
  organizeExamCatalog,
} from '../examGrouping';

function makeItem(overrides: Partial<ExamCatalogItem>): ExamCatalogItem {
  return {
    id: overrides.id || 'id-1',
    source: overrides.source || 'cloud',
    shortCode: overrides.shortCode || 'ABC123',
    title: overrides.title || 'Untitled Exam',
    subject: overrides.subject || 'Hóa học',
    authorName: overrides.authorName || 'Nam Hóa Học',
    timeLimitMinutes: overrides.timeLimitMinutes ?? 20,
    isLocked: overrides.isLocked ?? false,
    questionCount: overrides.questionCount ?? 10,
    createdAt: overrides.createdAt || '2026-12-15T10:00:00Z',
    category: overrides.category,
    groupName: overrides.groupName,
  };
}

describe('Azonam 1.1 Smart Exam Classification & Grouping', () => {
  it('organizes the 12 Chemistry 12 HK1 exams into 2 spotlight exams and 1 clean chapter group', () => {
    const items: ExamCatalogItem[] = [
      makeItem({
        id: '1',
        shortCode: 'MP6LLL',
        title: 'Tổng Hợp Trắc Nghiệm Đúng/Sai Hóa Học 12 — Học Kì I (17 Câu)',
        timeLimitMinutes: 90,
        questionCount: 17,
      }),
      makeItem({
        id: '2',
        shortCode: 'YR63A5',
        title: 'Tổng Hợp Trắc Nghiệm Hóa Học 12 — Học Kì I (159 Câu)',
        timeLimitMinutes: 180,
        questionCount: 159,
      }),
      makeItem({
        id: '3',
        shortCode: 'DCUZ6T',
        title: 'Trắc Nghiệm Hóa 12 HK1 — Chuyên Đề: Toán Polymer',
        timeLimitMinutes: 15,
        questionCount: 4,
      }),
      makeItem({
        id: '4',
        shortCode: 'R4BSHN',
        title: 'Trắc Nghiệm Hóa 12 HK1 — Chuyên Đề: Toán Amine – Amino acid',
        timeLimitMinutes: 15,
        questionCount: 4,
      }),
      makeItem({
        id: '5',
        shortCode: '2ADA6A',
        title: 'Trắc Nghiệm Hóa 12 HK1 — Chuyên Đề: Điện phân',
        timeLimitMinutes: 30,
        questionCount: 15,
      }),
      makeItem({
        id: '6',
        shortCode: '28AL5W',
        title: 'Trắc Nghiệm Hóa 12 HK1 — Chuyên Đề: Pin điện',
        timeLimitMinutes: 30,
        questionCount: 15,
      }),
      makeItem({
        id: '7',
        shortCode: 'XHJX85',
        title: 'Trắc Nghiệm Hóa 12 HK1 — Chuyên Đề: Tơ - Cao su',
        timeLimitMinutes: 22,
        questionCount: 11,
      }),
      makeItem({
        id: '8',
        shortCode: 'L8XYDH',
        title: 'Trắc Nghiệm Hóa 12 HK1 — Chuyên Đề: Chất dẻo - Composite',
        timeLimitMinutes: 20,
        questionCount: 10,
      }),
      makeItem({
        id: '9',
        shortCode: '98C5C3',
        title: 'Trắc Nghiệm Hóa 12 HK1 — Chuyên Đề: Polymer',
        timeLimitMinutes: 20,
        questionCount: 10,
      }),
      makeItem({
        id: '10',
        shortCode: 'LBJDS9',
        title: 'Trắc Nghiệm Hóa 12 HK1 — Chuyên Đề: Protein - Enzyme',
        timeLimitMinutes: 22,
        questionCount: 11,
      }),
      makeItem({
        id: '11',
        shortCode: '5HPDP6',
        title: 'Trắc Nghiệm Hóa 12 HK1 — Chuyên Đề: Amino acid - Peptide',
        timeLimitMinutes: 24,
        questionCount: 12,
      }),
      makeItem({
        id: '12',
        shortCode: 'V9N6UP',
        title: 'Trắc Nghiệm Hóa 12 HK1 — Chuyên Đề: Amine',
        timeLimitMinutes: 24,
        questionCount: 12,
      }),
    ];

    const organized = organizeExamCatalog(items);
    expect(organized.spotlight).toHaveLength(2);
    expect(organized.chapterGroups).toHaveLength(1);
    expect(organized.chapterGroups[0].groupName).toBe('Trắc Nghiệm Hóa 12 HK1');
    expect(organized.chapterGroups[0].items).toHaveLength(10);

    const titles = organized.chapterGroups[0].items.map((x) => x.displayTitle);
    expect(titles).toContain('Toán Polymer');
    expect(titles).toContain('Điện phân');
    expect(titles).toContain('Pin điện');
    expect(titles).toContain('Chất dẻo - Composite');
  });

  it('never mangles a single standalone title containing a dash without Chuyên đề marker', () => {
    const items: ExamCatalogItem[] = [
      makeItem({
        id: 'solo',
        title: 'Ôn tập Ester - Lipid',
        subject: 'Hóa học',
        questionCount: 12,
        timeLimitMinutes: 20,
      }),
    ];

    const organized = organizeExamCatalog(items);
    expect(organized.spotlight).toHaveLength(0);
    expect(organized.chapterGroups).toHaveLength(1);
    expect(organized.chapterGroups[0].groupName).toBe('Hóa học');
    expect(organized.chapterGroups[0].items[0].displayTitle).toBe('Ôn tập Ester - Lipid');
  });

  it('respects explicit category and groupName overrides over heuristics', () => {
    const forcedComprehensive = makeItem({
      id: 'exp-comp',
      title: 'Kiểm tra nhanh 10 câu',
      questionCount: 10,
      timeLimitMinutes: 10,
      category: 'comprehensive',
    });
    const forcedTopic = makeItem({
      id: 'exp-topic',
      title: 'Chương 1: Ester — Luyện tập nâng cao',
      questionCount: 45,
      timeLimitMinutes: 60,
      category: 'topic',
      groupName: 'Chương 1: Ester',
    });

    expect(classifyExamCategory(forcedComprehensive)).toBe('comprehensive');
    expect(classifyExamCategory(forcedTopic)).toBe('topic');

    const organized = organizeExamCatalog([forcedComprehensive, forcedTopic]);
    expect(organized.spotlight).toHaveLength(1);
    expect(organized.spotlight[0].item.id).toBe('exp-comp');
    expect(organized.chapterGroups).toHaveLength(1);
    expect(organized.chapterGroups[0].groupName).toBe('Chương 1: Ester');
    expect(organized.chapterGroups[0].items[0].displayTitle).toBe('Luyện tập nâng cao');
  });

  it('groups 2+ exams sharing a "<Prefix> — <Topic>" pattern even without the word Chuyên đề', () => {
    const items: ExamCatalogItem[] = [
      makeItem({ id: 'p1', subject: 'Vật lý', title: 'Vật Lý 12 — Dao động cơ' }),
      makeItem({ id: 'p2', subject: 'Vật lý', title: 'Vật Lý 12 — Sóng cơ' }),
    ];

    const organized = organizeExamCatalog(items);
    expect(organized.chapterGroups).toHaveLength(1);
    expect(organized.chapterGroups[0].groupName).toBe('Vật Lý 12');
    expect(organized.chapterGroups[0].items.map((x) => x.displayTitle)).toEqual([
      'Dao động cơ',
      'Sóng cơ',
    ]);
    expect(collectExistingGroupNames(items)).toEqual(['Vật Lý 12']);
  });

  it('extracts Chuyên đề prefix cleanly for standalone Chuyên đề titles', () => {
    const parts = extractTitleParts('Chuyên đề: Este - Lipit nâng cao');
    expect(parts).toEqual({
      prefix: '',
      topicTitle: 'Este - Lipit nâng cao',
      hasExplicitTopicMarker: true,
    });
  });
});
