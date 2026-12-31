"""turkish.jsonc kipinin başvuru dönüştürücüsü: kipin kurallarını uygular, Tecendil'in Literal Tengwar
yazımıyla ({tengwa}[işaret]) çıktı verir. Tecendil'in kendi motoru değildir; onun çıktısıyla karşılaştırmak içindir.
Kullanım: python3 kip.py sözcük ...   ya da   python3 kip.py --tablo sinama.tsv
"""
import json, re, sys, pathlib

def load(path):
    text = pathlib.Path(path).read_text(encoding="utf-8")
    text = re.sub(r"//[^\n]*", "", text)          # kipte "//" yalnız yorum için geçer
    return json.loads(text)

MODE = load(pathlib.Path(__file__).with_name("turkish.jsonc"))
# Tecendil's own rules the mode leaves out (it flags them as unnecessary)
BUILTIN = {"a": "[triple-dot-above]", "e": "[acute]", "i": "[dot-above]", "o": "[right-curl]", "u": "[left-curl]",
           "aa": "[triple-dot-above]{telco}[triple-dot-above]", "öö": "[double-acute]{telco}[double-acute]",
           "üü": "[double-dot-above]{telco}[double-dot-above]"}
MODE["map"] = {**BUILTIN, **MODE["map"]}
TOKEN = re.compile(r"\{[^}]*\}|\[[^\]]*\]")

def transcribe(word):
    for k, v in MODE["preprocess"].items():       # büyük I ve İ önce, sonra yabancı harfler
        word = word.replace(k, v)
    word = word.lower()
    keys = sorted(MODE["map"], key=len, reverse=True)
    out, i = [], 0                                 # out: [tengwa, [işaretler]]
    while i < len(word):
        key = next((k for k in keys if word.startswith(k, i)), None)
        if key is None:                            # kipte olmayan karakter (kesme işareti gibi): aynen
            out.append([word[i], [], "raw"]); i += 1; continue
        for tok in TOKEN.findall(MODE["map"][key]):
            if tok.startswith("{"):
                out.append([tok, [], "t"])
            else:                                  # işaret önceki tengwanın üstüne; ünlü işareti boş bir ünsüz arar
                vowel = tok not in ("[bar-below]", "[tilde-above]")
                host = out[-1] if out and out[-1][2] == "t" else None
                taken = host and any(m not in ("[bar-below]", "[tilde-above]") for m in host[1])
                if host is None or (vowel and taken) or (vowel and host[0] in ("{aara}",) and host[1]):
                    out.append(["{telco}", [], "t"]); host = out[-1]
                host[1].append(tok)
        i += len(key)
    return "".join(t if kind == "raw" else t + "".join(m) for t, m, kind in out)

if __name__ == "__main__":
    if sys.argv[1:2] == ["--tablo"]:
        rows = [l.rstrip("\n").split("\t") for l in open(sys.argv[2], encoding="utf-8") if not l.startswith("#")]
        print("# sözcük\tneyi sınıyor\tbeklenen (Literal Tengwar)")
        for w, what, *_ in rows:
            print(f"{w}\t{what}\t{transcribe(w)}")
    else:
        for w in sys.argv[1:]:
            print(w, transcribe(w))
