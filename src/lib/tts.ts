/**
 * 台灣發音 (Mandarin Taiwan) TTS 腳本
 */
export function speak(text: string) {
  if (!window.speechSynthesis) return;

  // 取消之前的朗讀
  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  
  // 嘗試尋找台灣繁體中文語音
  const voices = window.speechSynthesis.getVoices();
  
  // 優選順序：含有 "Taiwan" 的 zh-TW -> 其他 zh-TW -> zh-CN (備選)
  const twVoice = voices.find(v => v.lang.includes('TW') && (v.name.includes('Taiwan') || v.name.includes('Meijia'))) 
               || voices.find(v => v.lang === 'zh-TW')
               || voices.find(v => v.lang.includes('zh'));

  if (twVoice) {
    utterance.voice = twVoice;
  }
  
  utterance.lang = 'zh-TW';
  utterance.rate = 0.8; // 稍微放慢一點，適合學習
  utterance.pitch = 1.0;

  window.speechSynthesis.speak(utterance);
}

// 預加載語音列表 (部分瀏覽器需要)
if (typeof window !== 'undefined' && window.speechSynthesis) {
  window.speechSynthesis.onvoiceschanged = () => {
    window.speechSynthesis.getVoices();
  };
}
