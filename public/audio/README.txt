Zundamon says the names of the owner, asks in six languages whether you have
eaten, and says "student" in the text about Kick. The website credits the two
voices in data/statement*.md, below the copyright: "VOICEVOX:ずんだもん" and
"Voiceger:Zundamon". Keep the credits as long as one recording is in use.
Terms of the voices: https://zunko.jp/con_ongen_kiyaku.html

file                reading                     voice
xeraphinite.txt     セラフィナイト              VOICEVOX:ずんだもん
name-ja.txt         チェン コッ ヤオ            VOICEVOX:ずんだもん
name-yue.txt        Zeng⁶ Kok³ Jau⁴             Voiceger:Zundamon
name-zh.txt         Zhèng Kè yōu                Voiceger:Zundamon
name-en.txt         /kəˈjoʊ kiː dʒʌŋ/           Voiceger:Zundamon
eaten-zh.txt        吃了吗？                    Voiceger:Zundamon
eaten-yue.txt       食咗饭未呀？                Voiceger:Zundamon
eaten-ja.txt        ご飯食べた？                VOICEVOX:ずんだもん
eaten-ko.txt        밥 먹었어?                  Voiceger:Zundamon
eaten-teochew.txt   来食茶！ ライチャッテー     VOICEVOX:ずんだもん
eaten-hokkien.txt   食饱未？ チャッパーブエ     VOICEVOX:ずんだもん
student-zh.txt      学生 xuésheng               Voiceger:Zundamon
student-yue.txt     學生 hok6 saang1            Voiceger:Zundamon
student-ja.txt      学生 gakusei                VOICEVOX:ずんだもん
student-ko.txt      학생 haksaeng               Voiceger:Zundamon

VOICEVOX speaks Japanese only. Voiceger is the official model of the same voice
for the other languages. Both ran on the owner's computers, and no name was sent
to a service. The readings were given as phonemes and not as text, and the tones
of the Mandarin name were then set with Praat.

No model of the voice speaks Teochew or Hokkien. VOICEVOX says those two in
kana, and the pitch and the length of each mora were set to the tones as they
change in a sentence: lai7 ziah4 dê5 (low, low and short, high) and
tsia̍h pá buē (low and short, high falling, low).

A name alone is too short for Voiceger: its last syllable breaks up, or goes up
where it has to fall. The Cantonese one was therefore cut from a whole sentence
(鄭恪悠，食咗飯未呀？). It is the best of 160 takes in the voice of the word for
student, and nothing in it was set with Praat, which had made it sound like
somebody else.

"吃了吗？" was cut from 你好，吃了吗？ for the same reason. Alone it began far too
high. Its pitch was not changed.

Each file is an MP3 as a data URL, because download managers take over requests
for .mp3. To use another recording:
node -e "console.log('data:audio/mpeg;base64,' + require('fs').readFileSync('new.mp3', 'base64'))" > name-zh.txt

All are equally loud: -31 dB, K-weighted, over the loudest tenth of a second.
