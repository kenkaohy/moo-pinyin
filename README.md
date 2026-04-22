<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Moo你會拼音 (Moo Pinyin)

🔗 **Live Demo:** [https://moo-pinyin.web.app/](https://moo-pinyin.web.app/)

## 🌐 English

**Moo你會拼音 (Moo Pinyin)** is a web-based educational application designed to help elementary school students (Grades 1-6) learn Traditional Chinese characters. The app features a comprehensive dictionary of Chinese characters and provides pronunciations using both Pinyin (拼音) and Zhuyin/Bopomofo (注音).

**Key Features:**
- **Character Discovery:** Browse and search for characters with interactive flashcards.
- **Pronunciation & Details:** View stroke counts, radicals, meanings, and listen to correct pronunciations via Text-to-Speech (Taiwanese Mandarin).
- **Custom Practice Sheets:** Select up to 10 characters and generate custom printable worksheets (PDF/Word) for handwriting (田字格描紅), fill-in-the-blanks, or sentence-making exercises.
- **Progress Tracking:** Log in via Google to track daily learning streaks, mastered characters, and securely sync your vocabulary practice lists to the cloud via Firebase.

---

## 🇹🇼 繁體中文

**Moo你會拼音** 是一款專為國小生（一至六年級）設計的繁體中文學習網路應用程式。本應用程式收錄了豐富的國字字典，並支援「漢語拼音」與「注音符號」雙軌發音標示，幫助孩子輕鬆探索並學習國字。

**核心功能：**
- **字詞探索：** 提供互動式生字卡，可按年級或關鍵字（國字、拼音、注音、字義）搜尋生字。
- **發音與細節：** 詳細顯示生字的部首、筆劃與字義，並提供台灣口音的語音朗讀功能（TTS）。
- **自訂練習卷生成：** 挑選 10 個生字，即可一鍵生成並匯出客製化練習卷（支援 PDF / Word 格式），包含田字格描紅、拼音填空及造句練習。
- **學習進度追蹤：** 支援 Google 帳號登入，可將「我的練習清單」同步至 Firebase 雲端，並追蹤連續學習天數與已精通的國字數量。

---

## 💻 Run Locally / 本地運行

**Prerequisites:** Node.js

1. Install dependencies / 安裝套件:
   ```bash
   npm install
   ```
2. (Optional) Set the `GEMINI_API_KEY` in `.env.local` to your Gemini API key if utilizing AI features.
3. Start the development server / 啟動伺服器:
   ```bash
   npm run dev
   ```

## 🛠️ Tech Stack / 技術棧
- React 19 + TypeScript
- Vite
- Tailwind CSS v4 + Framer Motion
- Firebase (Hosting, Authentication, Firestore)
- Lucide Icons
