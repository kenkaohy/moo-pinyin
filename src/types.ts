export interface Character {
  id: string;
  char: string;
  pinyin: string;
  zhuyin: string; // 新增注音
  meaning: string;
  grade: number; 
  radical: string;
  strokeCount: number;
  examples: Array<{
    term: string;
    pinyin: string;
    zhuyin: string; // 新增注音
    meaning: string;
  }>;
}

export interface UserProgress {
  masteredCount: number;
  streak: number;
  recentActivity: Array<{
    id: string;
    type: 'practice' | 'new_lesson' | 'test';
    title: string;
    description: string;
    timestamp: string;
  }>;
}

export type View = 'dashboard' | 'library' | 'details' | 'generator' | 'settings';
