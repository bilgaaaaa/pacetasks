// Turkish, started with Plan my week. Each key is the English text exactly as
// written in the code, as in it.ts. Turkish is not offered in Settings yet: the
// app's older texts have no Turkish here, so it becomes a language once they do
// (Plan my week, phase 5). src/i18n/__tests__/tr.test.ts checks every entry is a
// text the code shows and keeps its values.
export const tr: Record<string, string> = {
  // Plan my week: a new day's start
  "1 task from yesterday went back to To do": "Dünden 1 görev Yapılacaklar'a geri döndü",
  "{0} tasks from yesterday went back to To do": "Dünden {0} görev Yapılacaklar'a geri döndü",
  "Plan them": "Planla",
  // Plan my week: tabs and windows
  Today: "Bugün",
  Plan: "Plan",
  "To do": "Yapılacaklar",
  Profile: "Profil",
  Settings: "Ayarlar",
  Close: "Kapat",
  "Calendars and widget": "Takvimler ve widget",
  "Calendar on Today": "Bugün'de takvim",
  "Show your calendar's events in their part of the day": "Takvim etkinliklerini günün ilgili bölümünde göster",
  // Plan my week: Profile window
  "Choose a photo": "Fotoğraf seç",
  "Change photo": "Fotoğrafı değiştir",
  "Remove photo": "Fotoğrafı kaldır",
  "Your photo stays on this iPhone.": "Fotoğrafın bu iPhone'da kalır.",
  "Your pace": "Senin tempon",
};
