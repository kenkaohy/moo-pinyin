/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BarChart2, 
  BookOpen, 
  LayoutDashboard, 
  FileText, 
  Settings, 
  Search, 
  Bell, 
  HelpCircle,
  TrendingUp,
  Award,
  ChevronRight,
  Download,
  Plus,
  Trash2,
  PenTool,
  ArrowLeft,
  CheckCircle2,
  X,
  Info,
  ExternalLink,
  Volume2,
  LogIn,
  LogOut
} from 'lucide-react';
import { View, Character } from './types';
import { CHARACTERS, MOCK_PROGRESS } from './data';
import { auth, db } from './lib/firebase';
import { 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut, 
  onAuthStateChanged,
  User
} from 'firebase/auth';
import { doc, onSnapshot, setDoc, getDoc } from 'firebase/firestore';
import { speak } from './lib/tts';

export default function App() {
  const [currentView, setCurrentView] = useState<View>('dashboard');
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState(''); // 即時輸入
  const [searchQuery, setSearchQuery] = useState(''); // 節流後的查詢
  const [selectedCharacter, setSelectedCharacter] = useState<Character | null>(null);
  const [practiceList, setPracticeList] = useState<Character[]>([]);
  const [notation, setNotation] = useState<'pinyin' | 'zhuyin'>('pinyin');
  const [selectedGrade, setSelectedGrade] = useState<number | 'all'>('all');
  const [exportedIds, setExportedIds] = useState<Set<string>>(new Set());
  const [showNotifications, setShowNotifications] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  // 模擬通知資料
  const notifications = [
    { id: 1, title: '系統通知', detail: '歡迎來到 Moo你會拼音！開始您的客製化練習卷吧。', time: '5分鐘前' },
    { id: 2, title: '學習提醒', detail: '您有 3 個生字已經超過一週未複習囉。', time: '1小時前' },
    { id: 3, title: '功能更新', detail: '我們新增了「已學習」標記功能，快去體驗看看！', time: '昨天' },
  ];

  // Firebase Auth Observer
  React.useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Sync Data with Firestore
  React.useEffect(() => {
    if (!user) {
      // 如果未登入，保留本地狀態（或保持為空）
      return;
    }

    const userDocRef = doc(db, 'users', user.uid);
    
    // 監聽雲端資料
    const unsubscribe = onSnapshot(userDocRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data.practiceList) {
          // 將 ID 轉換回 Character 物件
          const synchedList = data.practiceList
            .map((id: string) => CHARACTERS.find(c => c.id === id))
            .filter(Boolean) as Character[];
          setPracticeList(synchedList);
        }
        if (data.exportedIds) {
          setExportedIds(new Set(data.exportedIds));
        }
        if (data.settings) {
          if (data.settings.notation) setNotation(data.settings.notation);
          if (data.settings.grade) setSelectedGrade(data.settings.grade);
        }
      }
    });

    return () => unsubscribe();
  }, [user]);

  // 更新雲端資料的輔助函數
  const syncToCloud = async (updates: any) => {
    if (!user) return;
    const userDocRef = doc(db, 'users', user.uid);
    try {
      await setDoc(userDocRef, updates, { merge: true });
    } catch (err) {
      console.error('Failed to sync to cloud:', err);
    }
  };

  const login = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (err) {
      console.error('Login failed:', err);
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
      // 清空本地狀態
      setPracticeList([]);
      setExportedIds(new Set());
      setCurrentView('dashboard');
    } catch (err) {
      console.error('Logout failed:', err);
    }
  };

  // 實作簡單的搜尋節流 (Debounce)
  React.useEffect(() => {
    const handler = setTimeout(() => {
      setSearchQuery(searchInput);
    }, 300); // 延遲 300ms 再進行過濾
    return () => clearTimeout(handler);
  }, [searchInput]);

  // Filtering characters for the library
  const filteredCharacters = useMemo(() => {
    let result = CHARACTERS;
    
    if (selectedGrade !== 'all') {
      result = result.filter(c => c.grade === selectedGrade);
    }

    if (!searchQuery) return result;
    
    const lowerQuery = searchQuery.toLowerCase();
    return result.filter(c => 
      c.char.includes(searchQuery) || 
      c.pinyin.toLowerCase().includes(lowerQuery) ||
      c.zhuyin.includes(searchQuery) ||
      c.meaning.toLowerCase().includes(lowerQuery)
    );
  }, [searchQuery, selectedGrade]);

  const togglePractice = (char: Character) => {
    const isAlreadyIn = practiceList.find(c => c.id === char.id);
    let newList: Character[];
    if (isAlreadyIn) {
      newList = practiceList.filter(c => c.id !== char.id);
    } else {
      newList = [...practiceList, char];
    }
    setPracticeList(newList);
    syncToCloud({ practiceList: newList.map(c => c.id) });
  };

  const clearPracticeList = () => {
    setPracticeList([]);
    syncToCloud({ practiceList: [] });
  };

  const removeFromPractice = (id: string) => {
    const newList = practiceList.filter(c => c.id !== id);
    setPracticeList(newList);
    syncToCloud({ practiceList: newList.map(c => c.id) });
  };

  const markAsExported = (ids: string[]) => {
    const nextIds = new Set(exportedIds);
    ids.forEach(id => nextIds.add(id));
    setExportedIds(nextIds);
    syncToCloud({ exportedIds: Array.from(nextIds) });
  };

  const navigateToCharacter = (char: Character) => {
    setSelectedCharacter(char);
    setCurrentView('details');
  };

  return (
    <div className="flex min-h-screen bg-natural-bg font-sans text-natural-ink">
      {/* Sidebar */}
      <nav className="fixed inset-y-0 left-0 w-64 bg-natural-sidebar p-6 flex flex-col z-30 transition-all border-r border-natural-divider">
        <div className="mb-12">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-8 h-8 bg-natural-primary rounded-lg flex items-center justify-center text-white font-bold">M</div>
            <h1 className="text-2xl font-serif italic text-natural-secondary leading-tight">Moo你會拼音</h1>
          </div>
          <p className="text-xs text-natural-accent font-bold uppercase tracking-wider">繁體中文學習</p>
        </div>

        <div className="flex-1 space-y-4">
          <NavItem 
            active={currentView === 'dashboard'} 
            onClick={() => setCurrentView('dashboard')}
            icon={<LayoutDashboard size={20} />}
            label="學習儀表板" 
          />
          <NavItem 
            active={currentView === 'library' || currentView === 'details'} 
            onClick={() => setCurrentView('library')}
            icon={<BookOpen size={20} />}
            label="字詞探索" 
          />
          <NavItem 
            active={currentView === 'generator'} 
            onClick={() => setCurrentView('generator')}
            icon={<FileText size={20} />}
            label="練習卷生成" 
          />
          <NavItem 
            active={currentView === 'settings'} 
            onClick={() => setCurrentView('settings')}
            icon={<Settings size={20} />}
            label="設定" 
          />
        </div>

        <div className="mt-auto pt-6 flex items-center justify-between border-t border-natural-divider/50">
          <div className="flex items-center gap-3">
            {user ? (
              <img src={user.photoURL || ''} className="w-10 h-10 rounded-full border-2 border-natural-primary shadow-sm" />
            ) : (
              <div className="w-10 h-10 rounded-full bg-natural-divider flex items-center justify-center font-bold text-natural-secondary">?</div>
            )}
            <div>
              <p className="text-sm font-bold truncate max-w-[100px]">{user ? user.displayName : '未登入'}</p>
              <p className="text-xs text-natural-accent">{user ? '正式學員' : '訪客模式'}</p>
            </div>
          </div>
          <button 
            onClick={user ? logout : login}
            className="p-2 hover:bg-natural-divider rounded-lg transition-colors text-natural-accent hover:text-natural-primary"
            title={user ? '登出' : 'Google 登入'}
          >
            {user ? <LogOut size={18} /> : <LogIn size={18} />}
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 ml-64 p-8 pt-24 max-w-7xl mx-auto w-full">
        {/* Top Header */}
        <header className="fixed top-0 left-64 right-0 h-20 bg-natural-bg border-b-2 border-natural-border px-8 flex items-center justify-between z-20">
          <div className="relative w-96 group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-natural-accent group-focus-within:text-natural-primary transition-colors" size={18} />
            <input 
              type="text" 
              placeholder="搜尋漢字、拼音或注音..." 
              className="w-full bg-natural-panel border-none rounded-xl py-3 pl-10 pr-4 focus:outline-none focus:ring-2 focus:ring-natural-primary/20 transition-all text-sm text-natural-ink placeholder:text-natural-accent/60"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                if (currentView !== 'library' && currentView !== 'details') setCurrentView('library');
              }}
            />
          </div>
          
          <div className="flex items-center gap-4 text-natural-ink">
            <div className="relative">
              <button 
                onClick={() => {
                  setShowNotifications(!showNotifications);
                  setShowHelp(false);
                }}
                className={`p-2 rounded-full transition-colors relative ${showNotifications ? 'bg-natural-primary text-white' : 'hover:bg-natural-sidebar'}`}
              >
                <Bell size={20} />
                <span className="absolute top-2 right-2 w-2 h-2 bg-rose-500 rounded-full border-2 border-natural-bg"></span>
              </button>

              <AnimatePresence>
                {showNotifications && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    className="absolute right-0 mt-4 w-80 bg-white rounded-2xl shadow-2xl border border-natural-border p-4 z-50"
                  >
                    <div className="flex justify-between items-center mb-4">
                      <h5 className="font-bold">最新通知</h5>
                      <button onClick={() => setShowNotifications(false)}><X size={16} className="text-natural-accent" /></button>
                    </div>
                    <div className="space-y-3">
                      {notifications.map(n => (
                        <div key={n.id} className="p-3 bg-natural-panel rounded-xl hover:bg-natural-sidebar/30 transition-colors cursor-default">
                          <div className="flex justify-between mb-1">
                            <span className="text-xs font-bold text-natural-primary">{n.title}</span>
                            <span className="text-[10px] text-natural-accent">{n.time}</span>
                          </div>
                          <p className="text-xs leading-relaxed">{n.detail}</p>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="relative">
              <button 
                onClick={() => {
                  setShowHelp(!showHelp);
                  setShowNotifications(false);
                }}
                className={`p-2 rounded-full transition-colors ${showHelp ? 'bg-natural-primary text-white' : 'hover:bg-natural-sidebar'}`}
              >
                <HelpCircle size={20} />
              </button>

              <AnimatePresence>
                {showHelp && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    className="absolute right-0 mt-4 w-72 bg-white rounded-2xl shadow-2xl border border-natural-border p-6 z-50"
                  >
                    <div className="flex justify-between items-center mb-4">
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 bg-blue-50 text-blue-500 rounded-lg"><Info size={16} /></div>
                        <h5 className="font-bold">快速指南</h5>
                      </div>
                      <button onClick={() => setShowHelp(false)}><X size={16} className="text-natural-accent" /></button>
                    </div>
                    <ul className="space-y-4">
                      <li className="flex gap-3">
                        <div className="w-5 h-5 rounded-full bg-natural-divider flex items-center justify-center text-[10px] font-bold shrink-0">1</div>
                        <p className="text-xs text-natural-ink">在<b>字詞探索</b>中尋找並點選生字卡片上的 <Plus size={10} className="inline"/> 加入清單。</p>
                      </li>
                      <li className="flex gap-3">
                        <div className="w-5 h-5 rounded-full bg-natural-divider flex items-center justify-center text-[10px] font-bold shrink-0">2</div>
                        <p className="text-xs text-natural-ink">累計滿 10 個生字後，點選下方提視條進入<b>生成器</b>。</p>
                      </li>
                      <li className="flex gap-3">
                        <div className="w-5 h-5 rounded-full bg-natural-divider flex items-center justify-center text-[10px] font-bold shrink-0">3</div>
                        <p className="text-xs text-natural-ink">選擇練習模式與格式，點選<b>導出練習卷</b>即可下載！</p>
                      </li>
                    </ul>
                    <div className="mt-6 pt-4 border-t border-natural-divider">
                      <a href="#" className="flex items-center justify-between text-[10px] font-bold text-natural-primary hover:underline">
                        查看完整教學手冊
                        <ExternalLink size={12} />
                      </a>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* View Transition */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentView}
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.2 }}
          >
            {currentView === 'dashboard' && (
              <DashboardView 
                onCharClick={navigateToCharacter} 
                notation={notation} 
                onContinue={() => setCurrentView('library')} 
              />
            )}
            {currentView === 'library' && (
              <LibraryView 
                characters={filteredCharacters} 
                onCharClick={navigateToCharacter} 
                onAddToPractice={togglePractice}
                practiceList={practiceList}
                notation={notation}
                selectedGrade={selectedGrade}
                setSelectedGrade={setSelectedGrade}
                onGoToGenerator={() => setCurrentView('generator')}
                exportedIds={exportedIds}
              />
            )}
            {currentView === 'details' && selectedCharacter && (
              <DetailView 
                character={selectedCharacter} 
                onBack={() => setCurrentView('library')}
                onAddToPractice={togglePractice}
                isInPractice={!!practiceList.find(c => c.id === selectedCharacter.id)}
                notation={notation}
                isExported={exportedIds.has(selectedCharacter.id)}
              />
            )}
            {currentView === 'generator' && (
              <GeneratorView 
                practiceList={practiceList} 
                onRemove={removeFromPractice}
                onAddMore={() => setCurrentView('library')}
                onClearAll={clearPracticeList}
                onExportComplete={() => markAsExported(practiceList.map(c => c.id))}
              />
            )}
            {currentView === 'settings' && (
              <SettingsView 
                notation={notation} 
                setNotation={setNotation} 
                selectedGrade={selectedGrade}
                setSelectedGrade={setSelectedGrade}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}

// Sub-components

function NavItem({ icon, label, active, onClick }: { icon: React.ReactNode, label: string, active: boolean, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={`natural-sidebar-btn ${
        active 
          ? 'text-natural-primary border-b-2 border-natural-primary' 
          : 'text-natural-ink hover:text-natural-primary'
      }`}
    >
      <span className={active ? 'text-natural-primary' : 'text-natural-accent'}>{icon}</span>
      <span className="text-sm font-semibold">{label}</span>
    </button>
  );
}

function StatCard({ icon, label, value, colorClass }: { icon: React.ReactNode, label: string, value: string | number, colorClass: string }) {
  return (
    <div className="natural-card flex flex-col justify-between h-full group hover:translate-y-[-2px] transition-all">
      <div>
        <p className="text-[12px] text-natural-accent uppercase tracking-widest mb-4 font-bold">{label}</p>
        <p className="text-3xl font-bold text-natural-ink">{value}</p>
      </div>
      <div className={`mt-4 p-2 rounded-lg self-end scale-90 group-hover:scale-100 transition-transform ${colorClass}`}>
        {icon}
      </div>
    </div>
  );
}

// Views

function DashboardView({ onCharClick, notation, onContinue }: { onCharClick: (c: Character) => void, notation: 'pinyin' | 'zhuyin', onContinue: () => void }) {
  // 使用日期作為種子，每天隨機挑選一個字
  const dailyChar = useMemo(() => {
    const today = new Date();
    const dateSeed = today.getFullYear() * 10000 + (today.getMonth() + 1) * 100 + today.getDate();
    const index = dateSeed % CHARACTERS.length;
    return CHARACTERS[index];
  }, []);

  return (
    <div className="space-y-12">
      <div>
        <h2 className="text-3xl font-bold mb-2">歡迎回來，小明</h2>
        <div className="h-1 w-20 bg-natural-primary rounded-full"></div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Character of the Day */}
        <div className="lg:col-span-4 natural-card flex flex-col items-center justify-center text-center group cursor-pointer" onClick={() => onCharClick(dailyChar)}>
          <p className="text-[12px] uppercase tracking-widest text-natural-accent font-bold mb-8">今日主題生字</p>
          <div className="bg-natural-bg w-40 h-40 flex items-center justify-center rounded-2xl border-b-8 border-natural-primary shadow-lg group-hover:scale-105 transition-transform duration-300 relative">
            {notation === 'pinyin' ? (
              <ruby className="text-7xl font-chinese">
                {dailyChar.char}
                <rt>{dailyChar.pinyin}</rt>
              </ruby>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-7xl font-chinese">{dailyChar.char}</span>
                <span className="text-lg text-natural-accent font-chinese flex flex-col items-center">
                  {(dailyChar.zhuyin || '').split('').map((s, i) => (
                    <span key={i} className="leading-none">{s}</span>
                  ))}
                </span>
              </div>
            )}
            <button 
              onClick={(e) => { e.stopPropagation(); speak(dailyChar.char); }}
              className="absolute bottom-2 right-2 p-2 bg-natural-divider text-natural-primary rounded-full hover:bg-natural-primary hover:text-white transition-all opacity-0 group-hover:opacity-100 shadow-sm"
              title="台灣發音"
            >
              <Volume2 size={18} />
            </button>
          </div>
          <div className="mt-8 mb-8">
            <p className="text-xl font-bold mb-1">{dailyChar.meaning}</p>
            <div className="flex gap-1 justify-center mt-2">
              <span className="natural-pill">{dailyChar.grade} 年級</span>
              <span className="natural-pill">{dailyChar.strokeCount} 筆劃</span>
            </div>
          </div>
          <button className="natural-btn-primary w-full py-4 flex items-center justify-center gap-2">
            <PenTool size={18} />
            加入練習卷 +
          </button>
        </div>

        {/* Stats Grid */}
        <div className="lg:col-span-8 flex flex-col gap-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <StatCard 
              icon={<TrendingUp size={24} />} 
              label="連續學習天數" 
              value={MOCK_PROGRESS.streak} 
              colorClass="bg-natural-sidebar text-natural-primary"
            />
            <StatCard 
              icon={<Award size={24} />} 
              label="已精通國字" 
              value={MOCK_PROGRESS.masteredCount} 
              colorClass="bg-natural-divider text-natural-primary"
            />
            <div className="natural-card bg-natural-sidebar border-natural-primary/30 flex flex-col items-center justify-center text-center">
              <p className="text-[12px] uppercase tracking-widest text-natural-ink font-bold mb-2">今日進度</p>
              <div className="relative w-24 h-24 rounded-full border-8 border-natural-divider flex items-center justify-center">
                <div className="absolute inset-0 rounded-full border-t-8 border-natural-primary rotate-[45deg]"></div>
                <span className="font-bold text-xl">75%</span>
              </div>
              <p className="text-xs mt-3 font-medium">已學習 15 / 20 生字</p>
            </div>
          </div>

          {/* Continue Card */}
          <div className="bg-natural-sidebar rounded-2xl p-8 flex items-center justify-between border border-natural-border relative group overflow-hidden">
            <div className="relative z-10">
              <h4 className="text-xl font-bold mb-2">近期學習詞彙</h4>
              <div className="flex flex-wrap gap-2 mt-4">
                <span className="bg-white px-4 py-2 rounded-xl text-sm border border-natural-border shadow-sm">誠實 ({notation === 'pinyin' ? 'chéng shí' : 'ㄔㄥˊ ㄕˊ'})</span>
                <span className="bg-white px-4 py-2 rounded-xl text-sm border border-natural-border shadow-sm">勇敢 ({notation === 'pinyin' ? 'yǒng gǎn' : 'ㄩㄥˇ ㄍㄢˇ'})</span>
                <span className="bg-white px-4 py-2 rounded-xl text-sm border border-natural-border shadow-sm">毅力 ({notation === 'pinyin' ? 'yì lì' : 'ㄧˋ ㄌㄧˋ'})</span>
              </div>
            </div>
            <button 
              onClick={onContinue}
              className="natural-btn-primary px-8 py-3 shrink-0"
            >
              繼續學習
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function LibraryView({ 
  characters, 
  onCharClick, 
  onAddToPractice, 
  practiceList, 
  notation,
  selectedGrade,
  setSelectedGrade,
  onGoToGenerator,
  exportedIds
}: { 
  characters: Character[], 
  onCharClick: (c: Character) => void, 
  onAddToPractice: (c: Character) => void,
  practiceList: Character[],
  notation: 'pinyin' | 'zhuyin',
  selectedGrade: number | 'all',
  setSelectedGrade: (g: number | 'all') => void,
  onGoToGenerator: () => void,
  exportedIds: Set<string>
}) {
  const [displayCount, setDisplayCount] = useState(48); // 初始顯示數量

  // 當搜尋結果改變時，重置顯示數量
  React.useEffect(() => {
    setDisplayCount(48);
  }, [characters]);

  // 實作簡單的無限滾動
  const visibleCharacters = useMemo(() => {
    return characters.slice(0, displayCount);
  }, [characters, displayCount]);

  const loadMore = () => {
    if (displayCount < characters.length) {
      setDisplayCount(prev => prev + 48);
    }
  };

  return (
    <div className="space-y-8 pb-32">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h2 className="text-3xl font-bold mb-2">字詞探索</h2>
          <div className="h-1 w-20 bg-natural-primary rounded-full"></div>
        </div>
        
        <div className="flex gap-2 bg-natural-panel p-1 rounded-xl border border-natural-divider">
          <button 
            onClick={() => setSelectedGrade('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${selectedGrade === 'all' ? 'bg-natural-primary text-white' : 'text-natural-accent hover:text-natural-primary'}`}
          >
            全部
          </button>
          {[1, 2, 3, 4, 5, 6].map(g => (
            <button 
              key={g}
              onClick={() => setSelectedGrade(g)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${selectedGrade === g ? 'bg-natural-primary text-white' : 'text-natural-accent hover:text-natural-primary'}`}
            >
              {g}年級
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-6">
        {visibleCharacters.map(c => {
          const isAdded = !!practiceList.find(p => p.id === c.id);
          const isExported = exportedIds.has(c.id);
          return (
            <div 
              key={c.id} 
              className={`natural-card p-4 aspect-square flex flex-col items-center justify-center group relative cursor-pointer transition-all ${isAdded ? 'border-natural-primary bg-natural-sidebar/20' : 'hover:bg-natural-bg'} ${isExported ? 'opacity-80 shadow-inner' : ''}`}
              onClick={() => onCharClick(c)}
            >
              {isExported && (
                <div className="absolute top-2 left-2 bg-green-100 text-green-700 px-1.5 py-0.5 rounded text-[8px] font-bold flex items-center gap-0.5 shadow-sm">
                  <CheckCircle2 size={8} /> 已學習
                </div>
              )}

              <div className={`absolute top-2 right-2 flex flex-col gap-1 transition-opacity ${isAdded ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
                <button 
                  onClick={(e) => { e.stopPropagation(); onAddToPractice(c); }}
                  className={`p-1.5 rounded-full transition-all ${isAdded ? 'bg-natural-primary text-white scale-110 shadow-md' : 'text-natural-accent hover:text-natural-primary hover:bg-natural-divider/50'}`}
                >
                  {isAdded ? <CheckCircle2 size={14} /> : <Plus size={14} />}
                </button>
                <button 
                  onClick={(e) => { e.stopPropagation(); speak(c.char); }}
                  className="p-1.5 rounded-full text-natural-accent hover:text-blue-500 hover:bg-blue-50 transition-all shadow-sm"
                  title="朗讀"
                >
                  <Volume2 size={14} />
                </button>
              </div>
              
              {notation === 'pinyin' ? (
                <ruby className="text-4xl font-chinese mb-1 group-hover:scale-110 transition-transform">
                  {c.char}
                  <rt className="text-[10px]">{c.pinyin}</rt>
                </ruby>
              ) : (
                <div className="flex items-center gap-1 mb-1 group-hover:scale-110 transition-transform">
                  <span className="text-4xl font-chinese">{c.char}</span>
                  <span className="text-[10px] text-natural-accent font-chinese leading-tight flex flex-col items-center">
                    {(c.zhuyin || '').split('').map((s, i) => (
                      <span key={i}>{s}</span>
                    ))}
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {displayCount < characters.length && (
        <div className="flex justify-center pt-8">
          <button 
            onClick={loadMore}
            className="natural-btn-outline px-12 py-3 text-sm"
          >
            載入更多 ...
          </button>
        </div>
      )}

      {/* 浮動狀態欄：提供直覺的下一步指引 */}
      <AnimatePresence>
        {practiceList.length > 0 && (
          <motion.div 
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 w-[90%] max-w-2xl"
          >
            <div className="bg-natural-ink text-natural-bg p-4 rounded-2xl shadow-2xl flex items-center justify-between border border-white/10">
              <div className="flex items-center gap-4">
                <div className="bg-natural-primary p-2 rounded-xl">
                  <FileText size={20} className="text-white" />
                </div>
                <div>
                  <p className="text-sm font-bold">已挑選 {practiceList.length} 個生字</p>
                  <p className="text-[10px] opacity-70">
                    {practiceList.length < 10 ? `還差 ${10 - practiceList.length} 個字即可生成練習卷` : '已達到建議數量，可以生成練習卷囉！'}
                  </p>
                </div>
              </div>
              <button 
                onClick={onGoToGenerator}
                className="bg-natural-primary hover:bg-natural-secondary text-white px-6 py-2 rounded-xl text-sm font-bold transition-all flex items-center gap-2 group"
              >
                前往生成
                <ChevronRight size={16} className="group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function DetailView({ character, onBack, onAddToPractice, isInPractice, notation, isExported }: { 
  character: Character, 
  onBack: () => void,
  onAddToPractice: (c: Character) => void,
  isInPractice: boolean,
  notation: 'pinyin' | 'zhuyin',
  isExported: boolean
}) {
  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4">
      <button onClick={onBack} className="flex items-center gap-2 text-natural-accent hover:text-natural-primary font-bold transition-colors">
        <ArrowLeft size={18} />
        返回字庫
      </button>

      <div className="bg-natural-sidebar rounded-[2rem] p-8 flex flex-col md:flex-row gap-8 items-center md:items-start border border-natural-border shadow-sm">
        <div className="bg-white w-40 h-40 shrink-0 flex flex-col items-center justify-center rounded-2xl border-b-8 border-natural-primary shadow-xl relative group">
           {notation === 'pinyin' ? (
             <ruby className="text-7xl font-chinese">
                {character.char}
                <rt>{character.pinyin}</rt>
              </ruby>
           ) : (
             <div className="flex items-center gap-2">
               <span className="text-7xl font-chinese">{character.char}</span>
               <span className="text-lg text-natural-accent font-chinese flex flex-col items-center">
                 {(character.zhuyin || '').split('').map((s, i) => (
                   <span key={i} className="leading-none">{s}</span>
                 ))}
               </span>
             </div>
           )}
           <button 
             onClick={() => speak(character.char)}
             className="absolute bottom-2 right-2 p-2 bg-natural-divider text-natural-primary rounded-full hover:bg-natural-primary hover:text-white transition-all opacity-0 group-hover:opacity-100 shadow-sm"
             title="台灣發音"
           >
             <Volume2 size={20} />
           </button>
        </div>

        <div className="flex-1 space-y-4">
          <div className="flex flex-col md:flex-row justify-between items-start gap-4">
            <div>
              <h3 className="text-3xl font-bold">{character.meaning}</h3>
              {isExported && (
                <div className="mt-2 text-green-600 font-bold text-xs inline-flex items-center gap-1 bg-green-50 px-2 py-1 rounded-lg">
                  <CheckCircle2 size={12} /> 此生字已匯出過練習卷
                </div>
              )}
            </div>
            <button 
              onClick={() => onAddToPractice(character)}
              className={`natural-btn-primary px-8 py-3 transition-colors ${isInPractice ? 'bg-natural-ink text-natural-bg' : ''}`}
            >
              {isInPractice ? '已加入練習 (點擊取消)' : '加入練習卷 +'}
            </button>
          </div>

          <div className="flex flex-wrap gap-2 pt-4">
            <span className="natural-pill">常用詞彙</span>
            <span className="natural-pill">筆劃：{character.strokeCount}</span>
            <span className="natural-pill">部首：{character.radical}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
         <div className="natural-card">
            <h4 className="text-xl font-bold mb-6">範例詞彙</h4>
            <div className="space-y-4">
              {character.examples.map((ex, i) => (
                <div key={i} className="flex justify-between items-center p-4 bg-natural-panel rounded-xl group hover:bg-white border border-transparent hover:border-natural-border transition-all">
                  <div className="flex items-center gap-4">
                    <button 
                      onClick={() => speak(ex.term)}
                      className="p-2 bg-natural-divider text-natural-primary rounded-full hover:bg-natural-primary hover:text-white transition-all shadow-sm shrink-0"
                      title="發音"
                    >
                      <Volume2 size={16} />
                    </button>
                    <div>
                      <p className="text-xl font-bold mb-0.5">{ex.term}</p>
                      <p className="text-[10px] text-natural-accent italic leading-tight font-chinese">{notation === 'pinyin' ? ex.pinyin : ex.zhuyin}</p>
                    </div>
                  </div>
                  <p className="text-sm font-medium text-right ml-4">{ex.meaning}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="natural-card bg-natural-panel/50 border-dashed border-2 flex flex-col items-center justify-center py-12">
            <PenTool size={48} className="text-natural-divider mb-4" />
            <p className="text-natural-accent font-bold">筆順練習區</p>
            <p className="text-xs text-natural-accent italic mt-2">即將推出：畫布書寫練習</p>
          </div>
      </div>
    </div>
  );
}

function GeneratorView({ practiceList, onRemove, onAddMore, onClearAll, onExportComplete }: { 
  practiceList: Character[], 
  onRemove: (id: string) => void,
  onAddMore: () => void,
  onClearAll: () => void,
  onExportComplete: () => void
}) {
  const [isExporting, setIsExporting] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);

  const handleExport = () => {
    setIsExporting(true);
    // 實際上產生一份可供列印的 HTML 練習卷並自動觸發下載
    setTimeout(() => {
      // 產生簡單的 HTML 內容
      const charsHtml = practiceList.map(c => `
        <div style="border: 2px dashed #D4A373; padding: 20px; text-align: center; border-radius: 8px;">
          <ruby style="font-size: 48px; font-family: sans-serif;">
            ${c.char}
            <rt style="font-size: 16px; color: #A69076;">${c.pinyin}</rt>
          </ruby>
          <div style="margin-top: 20px; height: 100px; border: 1px solid #EAE0D5; display: flex; flex-direction: column;">
             <div style="flex: 1; border-bottom: 1px dotted #EAE0D5;"></div>
             <div style="flex: 1; border-bottom: 1px dotted #EAE0D5;"></div>
             <div style="flex: 1;"></div>
          </div>
        </div>
      `).join('');

      const htmlContent = `
        <!DOCTYPE html>
        <html lang="zh-TW">
        <head>
          <meta charset="UTF-8">
          <title>Moo你會拼音 - 練習卷</title>
          <style>
            body { font-family: system-ui, sans-serif; padding: 40px; color: #5E503F; background: #FDFBF7; }
            .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 20px; }
            h1 { text-align: center; color: #5E503F; }
            @media print {
              body { background: white; padding: 0; }
              .grid { grid-template-columns: repeat(4, 1fr); gap: 10px; }
            }
          </style>
        </head>
        <body>
          <h1>Moo你會拼音 - 客製化練習卷</h1>
          <div class="grid">
            ${charsHtml}
          </div>
          <p style="text-align: center; margin-top: 40px; color: #A69076; font-size: 12px;">列印此頁面進行手寫練習 (Ctrl+P / Cmd+P)</p>
          <script>
            // 嘗試自動開啟列印視窗
            window.onload = () => setTimeout(() => window.print(), 500);
          </script>
        </body>
        </html>
      `;

      // 建立 Blob 與動態下載連結
      const blob = new Blob([htmlContent], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `practice_worksheet_${new Date().getTime()}.html`;
      document.body.appendChild(a);
      a.click();
      
      // 清理
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      onExportComplete();
      setIsExporting(false);
      setExportSuccess(true);
      setTimeout(() => setExportSuccess(false), 5000);
    }, 1500);
  };

  return (
    <div className="flex flex-col lg:flex-row gap-8 h-[calc(100vh-14rem)] overflow-hidden">
      {/* Content Area */}
      <div className="flex-1 space-y-8 overflow-y-auto pr-4 font-sans">
        <div>
          <h2 className="text-3xl font-bold mb-2">練習卷生成器</h2>
          <div className="h-1 w-20 bg-natural-primary rounded-full"></div>
        </div>
        
        <div className="natural-card min-h-[400px]">
           <div className="flex justify-between items-center mb-8">
              <div>
                <p className="text-[12px] uppercase tracking-widest text-natural-accent font-bold">已選擇生字 ({practiceList.length}/10)</p>
                {practiceList.length > 0 && (
                  <button onClick={onClearAll} className="text-[10px] text-rose-500 font-bold hover:underline mt-1 transition-all">清空清單</button>
                )}
              </div>
              <button onClick={onAddMore} className="bg-natural-divider px-4 py-1.5 rounded-full text-xs font-bold hover:bg-natural-border transition-colors">搜尋新字 +</button>
           </div>

           {practiceList.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-center text-natural-accent">
                <PenTool size={48} className="mb-4 opacity-20" />
                <p>列表為空，請先加入感興趣的國字</p>
              </div>
           ) : (
              <div className="flex flex-wrap gap-3">
                {practiceList.map(c => (
                  <div key={c.id} className="natural-pill-outline py-2 px-4 flex items-center gap-3">
                    <span className="text-xl font-chinese">{c.char}</span>
                    <button onClick={() => onRemove(c.id)} className="text-natural-accent hover:text-rose-500 transition-colors">
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
           )}
        </div>
      </div>

      {/* Control Panel Panel */}
      <aside className="w-full lg:w-80 bg-natural-panel rounded-2xl p-6 border border-natural-divider flex flex-col gap-6 shadow-sm">
        <div>
           <p className="text-[12px] uppercase tracking-widest text-natural-accent font-bold mb-4">匯出格式</p>
           <div className="space-y-3">
              <label className="flex items-center gap-3 bg-white p-3 rounded-xl border border-natural-border cursor-pointer transition-colors hover:border-natural-primary">
                <input type="radio" name="fmt" defaultChecked className="text-natural-primary focus:ring-natural-primary" />
                <span className="text-sm font-bold">PDF (適合列印)</span>
              </label>
              <label className="flex items-center gap-3 bg-white p-3 rounded-xl border border-natural-border cursor-pointer transition-colors hover:border-natural-primary">
                <input type="radio" name="fmt" className="text-natural-primary focus:ring-natural-primary" />
                <span className="text-sm font-bold">Word (可編輯)</span>
              </label>
           </div>
        </div>

        <div>
           <p className="text-[12px] uppercase tracking-widest text-natural-accent font-bold mb-4">練習模式</p>
           <select className="w-full bg-white border border-natural-border rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-natural-primary/50 text-sm font-bold">
              <option>田字格描紅</option>
              <option>拼音填空</option>
              <option>造句練習</option>
           </select>
        </div>

        <div className="mt-auto pt-6 border-t border-natural-divider space-y-4">
          <AnimatePresence>
            {exportSuccess && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="bg-green-100 text-green-700 p-3 rounded-xl text-center text-xs font-bold"
              >
                🎉 練習卷已準備好！請檢查下載夾
              </motion.div>
            )}
          </AnimatePresence>

          <button 
            disabled={practiceList.length < 10 || isExporting}
            onClick={handleExport}
            className="natural-btn-dark w-full py-4 disabled:opacity-50 disabled:cursor-not-allowed shadow-xl shadow-natural-ink/10 flex flex-col items-center justify-center gap-1"
          >
            <div className="flex items-center gap-2">
              {isExporting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>生成中...</span>
                </>
              ) : (
                <span>導出練習卷</span>
              )}
            </div>
            {practiceList.length < 10 && !isExporting && (
              <span className="text-[9px] opacity-60 font-medium">還需挑選 {10 - practiceList.length} 個生字</span>
            )}
          </button>
          <p className="text-[10px] text-natural-accent text-center italic font-bold">
            💡 手寫練習有助於加深記憶
          </p>
        </div>
      </aside>
    </div>
  );
}

function SettingsView({ 
  notation, 
  setNotation, 
  selectedGrade, 
  setSelectedGrade 
}: { 
  notation: 'pinyin' | 'zhuyin', 
  setNotation: (n: 'pinyin' | 'zhuyin') => void,
  selectedGrade: number | 'all',
  setSelectedGrade: (g: number | 'all') => void
}) {
  return (
    <div className="max-w-2xl mx-auto space-y-8 animate-in fade-in zoom-in-95">
      <h2 className="text-3xl font-bold">個人設定</h2>
      
      <div className="natural-card bg-natural-sidebar border-none shadow-none">
          <h3 className="text-[12px] uppercase tracking-widest text-natural-accent font-bold mb-6">個人成就</h3>
          <div className="flex items-center gap-6">
            <div className="w-20 h-20 rounded-full bg-white flex items-center justify-center shadow-lg border-4 border-natural-primary">
               <Award size={40} className="text-natural-primary" />
            </div>
            <div className="flex-1">
              <p className="text-xl font-bold">林小明</p>
              <p className="text-sm text-natural-ink italic">國中一年級 · 傳統國字學習者</p>
            </div>
          </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-1 gap-4">
         <div className="natural-card py-4 px-6 flex justify-between items-center hover:bg-natural-sidebar/30 transition-colors">
            <div>
              <p className="text-[10px] text-natural-accent font-bold uppercase">注音/拼音切換</p>
              <p className="font-bold">目前模式：{notation === 'pinyin' ? '漢語拼音' : '注音符號'}</p>
            </div>
            <div className="flex bg-natural-divider rounded-xl p-1">
              <button 
                onClick={() => setNotation('pinyin')}
                className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${notation === 'pinyin' ? 'bg-white shadow-sm' : 'text-natural-accent'}`}
              >
                拼音
              </button>
              <button 
                onClick={() => setNotation('zhuyin')}
                className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${notation === 'zhuyin' ? 'bg-white shadow-sm' : 'text-natural-accent'}`}
              >
                注音
              </button>
            </div>
         </div>

         <div className="natural-card py-4 px-6 flex justify-between items-center bg-white">
            <div>
              <p className="text-[10px] text-natural-accent font-bold uppercase">年級難度設定</p>
              <p className="font-bold">目前選擇：{selectedGrade === 'all' ? '所有年級' : `${selectedGrade} 年級`}</p>
            </div>
            <select 
              value={selectedGrade} 
              onChange={(e) => setSelectedGrade(e.target.value === 'all' ? 'all' : Number(e.target.value))}
              className="bg-natural-divider rounded-xl px-4 py-2 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-natural-primary"
            >
              <option value="all">所有年級</option>
              {[1, 2, 3, 4, 5, 6].map(g => (
                <option key={g} value={g}>{g} 年級</option>
              ))}
            </select>
         </div>

         {[
           { label: '顯示字體', value: '標準國字體' },
           { label: '音效設定', value: '環境白噪音 (Sahara)' },
         ].map((setting, idx) => (
           <div key={idx} className="natural-card py-4 px-6 flex justify-between items-center hover:bg-natural-sidebar/30 transition-colors cursor-pointer group">
              <div>
                <p className="text-[10px] text-natural-accent font-bold uppercase">{setting.label}</p>
                <p className="font-bold">{setting.value}</p>
              </div>
              <ChevronRight size={16} className="text-natural-divider group-hover:text-natural-primary transition-all" />
           </div>
         ))}
      </div>
    </div>
  );
}
