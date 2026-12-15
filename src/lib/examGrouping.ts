import type { ExamCatalogItem, ExamCategory } from '../types/exam';

export interface ClassifiedExamItem {
  item: ExamCatalogItem;
  category: ExamCategory;
  groupName: string;
  displayTitle: string;
  subtitle: string;
}

export interface ExamChapterGroup {
  id: string;
  groupName: string;
  subject: string;
  items: ClassifiedExamItem[];
}

export interface OrganizedCatalog {
  spotlight: ClassifiedExamItem[];
  chapterGroups: ExamChapterGroup[];
  allClassified: ClassifiedExamItem[];
}

export interface TitleParts {
  prefix: string;
  topicTitle: string;
  hasExplicitTopicMarker: boolean;
}

const COMPREHENSIVE_TITLE_REGEX =
  /(tổng\s*hợp|thi\s*thử|giữa\s*k[ìỳ]|cuối\s*k[ìỳ]|khảo\s*sát|minh\s*họa)/i;

const EXPLICIT_TOPIC_WITH_PREFIX_REGEX =
  /^(.+?)\s*[—–\-|:]\s*chuyên\s*đề\s*[:–\-]?\s*(.+)$/i;

const EXPLICIT_TOPIC_ONLY_REGEX = /^chuyên\s*đề\s*[:–\-]\s*(.+)$/i;

const PREFIX_DASH_TOPIC_REGEX = /^(.+?)\s+[—–\-]\s+(.+)$/;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function classifyExamCategory(item: ExamCatalogItem): ExamCategory {
  if (item.category === 'comprehensive' || item.category === 'topic') {
    return item.category;
  }

  if (
    COMPREHENSIVE_TITLE_REGEX.test(item.title) ||
    item.questionCount >= 35 ||
    item.timeLimitMinutes >= 60
  ) {
    return 'comprehensive';
  }

  return 'topic';
}

export function extractTitleParts(title: string): TitleParts | null {
  const trimmed = title.trim();
  if (!trimmed) return null;

  const explicitWithPrefix = trimmed.match(EXPLICIT_TOPIC_WITH_PREFIX_REGEX);
  if (explicitWithPrefix) {
    const prefix = explicitWithPrefix[1].trim();
    const topicTitle = explicitWithPrefix[2].trim();
    if (prefix && topicTitle) {
      return { prefix, topicTitle, hasExplicitTopicMarker: true };
    }
  }

  const explicitOnly = trimmed.match(EXPLICIT_TOPIC_ONLY_REGEX);
  if (explicitOnly) {
    const topicTitle = explicitOnly[1].trim();
    if (topicTitle) {
      return { prefix: '', topicTitle, hasExplicitTopicMarker: true };
    }
  }

  const prefixDash = trimmed.match(PREFIX_DASH_TOPIC_REGEX);
  if (prefixDash) {
    const prefix = prefixDash[1].trim();
    const topicTitle = prefixDash[2].trim();
    if (prefix && topicTitle) {
      return { prefix, topicTitle, hasExplicitTopicMarker: false };
    }
  }

  return null;
}

function stripExplicitGroupPrefix(title: string, groupName: string): string {
  const escapedGroup = escapeRegExp(groupName.trim());
  const pattern = new RegExp(
    `^${escapedGroup}\\s*(?:[—–\\-|:]\\s*(?:chuyên\\s*đề\\s*[:–\\-]?)?\\s*)(.+)$`,
    'i'
  );
  const match = title.trim().match(pattern);
  if (match && match[1]?.trim()) {
    return match[1].trim();
  }
  return title.trim();
}

export function organizeExamCatalog(items: ExamCatalogItem[]): OrganizedCatalog {
  const spotlight: ClassifiedExamItem[] = [];
  const allClassified: ClassifiedExamItem[] = [];
  const topicRaw: Array<{ item: ExamCatalogItem; parts: TitleParts | null }> = [];

  for (const item of items) {
    const category = classifyExamCategory(item);
    if (category === 'comprehensive') {
      const classified: ClassifiedExamItem = {
        item,
        category: 'comprehensive',
        groupName: item.groupName?.trim() || 'Đề Tổng Hợp Trọng Tâm',
        displayTitle: item.title,
        subtitle: item.subject || 'Tổng hợp',
      };
      spotlight.push(classified);
      allClassified.push(classified);
    } else {
      topicRaw.push({
        item,
        parts: item.groupName?.trim() ? null : extractTitleParts(item.title),
      });
    }
  }

  // Pass 1: count normalized prefixes among topic exams without explicit groupName
  const prefixCounts = new Map<string, number>();
  for (const entry of topicRaw) {
    const prefix = entry.parts?.prefix.trim().toLowerCase();
    if (prefix) {
      prefixCounts.set(prefix, (prefixCounts.get(prefix) ?? 0) + 1);
    }
  }

  // Pass 2: group topic exams cleanly without mangling standalone titles
  const groupMap = new Map<
    string,
    { groupName: string; subjectCounts: Map<string, number>; items: ClassifiedExamItem[] }
  >();

  for (const { item, parts } of topicRaw) {
    const explicitGroup = item.groupName?.trim();
    let groupName: string;
    let displayTitle: string;
    let subtitle: string;

    if (explicitGroup) {
      groupName = explicitGroup;
      displayTitle = stripExplicitGroupPrefix(item.title, explicitGroup) || item.title;
      subtitle = item.subject || 'Tổng hợp';
    } else if (
      parts &&
      (parts.hasExplicitTopicMarker ||
        (parts.prefix ? (prefixCounts.get(parts.prefix.trim().toLowerCase()) ?? 0) >= 2 : false))
    ) {
      groupName = parts.prefix.trim() || `${item.subject || 'Tổng hợp'} — Chuyên Đề`;
      displayTitle = parts.topicTitle.trim() || item.title;
      subtitle = parts.prefix.trim() || item.subject || 'Chuyên đề';
    } else {
      groupName = item.subject?.trim() || 'Tổng hợp';
      displayTitle = item.title;
      subtitle = item.subject || 'Tổng hợp';
    }

    const classified: ClassifiedExamItem = {
      item,
      category: 'topic',
      groupName,
      displayTitle,
      subtitle,
    };
    allClassified.push(classified);

    const groupKey = groupName.toLowerCase();
    let bucket = groupMap.get(groupKey);
    if (!bucket) {
      bucket = {
        groupName,
        subjectCounts: new Map<string, number>(),
        items: [],
      };
      groupMap.set(groupKey, bucket);
    }
    bucket.items.push(classified);
    const subj = item.subject?.trim() || 'Tổng hợp';
    bucket.subjectCounts.set(subj, (bucket.subjectCounts.get(subj) ?? 0) + 1);
  }

  const chapterGroups: ExamChapterGroup[] = Array.from(groupMap.entries())
    .map(([key, bucket]) => {
      let dominantSubject = 'Tổng hợp';
      let maxCount = -1;
      for (const [subj, count] of bucket.subjectCounts.entries()) {
        if (count > maxCount) {
          maxCount = count;
          dominantSubject = subj;
        }
      }
      return {
        id: key,
        groupName: bucket.groupName,
        subject: dominantSubject,
        items: bucket.items,
      };
    })
    .sort((a, b) => {
      if (b.items.length !== a.items.length) {
        return b.items.length - a.items.length;
      }
      return a.groupName.localeCompare(b.groupName, 'vi');
    });

  return { spotlight, chapterGroups, allClassified };
}

export function collectExistingGroupNames(items: ExamCatalogItem[]): string[] {
  const { chapterGroups } = organizeExamCatalog(items);
  const seen = new Set<string>();
  const names: string[] = [];
  for (const group of chapterGroups) {
    const trimmed = group.groupName.trim();
    if (trimmed && !seen.has(trimmed.toLowerCase())) {
      seen.add(trimmed.toLowerCase());
      names.push(trimmed);
    }
  }
  return names.sort((a, b) => a.localeCompare(b, 'vi'));
}
