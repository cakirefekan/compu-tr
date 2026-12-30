// Lesson 17's strings (sheets/states.js, ui/statesdialog.js), key: [tr, en], merged into strings.js. Turkish:
// information container "bilgi kabı", work in progress "devam eden çalışma", shared "paylaşılan", published
// "yayımlanan", archive "arşiv", journal "kayıt" (our translations of the English terms, which the lesson gives too).
export const ISO = {
  "st.wip": ["Devam eden çalışma", "Work in progress"], "st.shared": ["Paylaşıldı", "Shared"], "st.published": ["Yayımlandı", "Published"],
  "st.to.wip": ["Çalışmaya geri al", "Back to work in progress"], "st.to.shared": ["Paylaş", "Share"], "st.to.published": ["Yayımla", "Publish"],
  "err.model.STATE_UNKNOWN": ["Böyle bir durum yok: {state}", "No such state: {state}"],
  "err.model.STATE_MOVE": ["Bu geçiş yapılamaz: {from} → {to} (devam eden çalışma önce paylaşılır, sonra yayımlanır)", "This move is not allowed: {from} → {to} (work in progress is shared first, then published)"],
  "err.model.STATE_DATE": ["Tarih YYYY-AA-GG biçiminde olmalı: {date}", "The date must be YYYY-MM-DD: {date}"],
  "err.model.STATE_NOTE_EMPTY": ["Her geçişe kısa bir not yazın (neden, kim için)", "Write a short note for every move (why, for whom)"],
  "err.model.STATE_NOTE_LONG": ["Not en çok {max} karakter olabilir", "A note can be at most {max} characters"],
  "ui.st.title": ["Paftaların durumu", "Sheet states"],
  "ui.st.intro": ["Her pafta bir bilgi kabıdır. Durum bir etikettir; her geçiş tarih ve notla kayda yazılır. Bu, ortak veri ortamı fikrinin tek kişilik basit bir alıştırmasıdır, standardın kendisi değildir.", "Each sheet is an information container. The state is a label; every move is written to the journal with a date and a note. This is a simple one-person practice of the common data environment idea, not the standard itself."],
  "ui.st.sheet": ["Pafta", "Sheet"], "ui.st.state": ["Durum", "State"], "ui.st.move": ["Geçiş", "Move"],
  "ui.st.date": ["Tarih", "Date"], "ui.st.note": ["Not", "Note"], "ui.st.notePh": ["ör. koordinasyon için paylaşıldı", "e.g. shared for coordination"],
  "ui.st.journal": ["Arşiv: geçiş kaydı", "Archive: the journal of moves"], "ui.st.empty": ["Henüz geçiş yok.", "No moves yet."],
  "ui.st.seq": ["Sıra", "No"], "ui.st.fromTo": ["Önce → sonra", "From → to"],
  "ui.st.pdfNote": ["Durum paftayı kilitlemez: paylaştığınız ya da yayımladığınız anın sabit kopyası, o an indirdiğiniz PDF'tir.", "The state does not lock the sheet: the fixed copy of the moment you share or publish is the PDF you download then."],
  "ui.st.done": ["{sheet}: {state}", "{sheet}: {state}"], "ui.st.noSheets": ["Önce bir pafta yapın.", "Make a sheet first."],
  "ui.st.inProps": ["Bilgi kabı durumu", "Information container state"], "ui.st.open": ["Durum ve kayıt…", "State and journal…"],
  "shell.cmd.states": ["Paftaların durumu", "Sheet states"], "shell.d.states": ["Devam eden çalışma, paylaşıldı, yayımlandı; geçiş kaydı", "Work in progress, shared, published; the journal of moves"],
};
