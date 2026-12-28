Zundamon says the names of the owner, and asks in four languages whether you
have eaten. The website credits the two voices in data/statement*.md, below the
copyright: "VOICEVOX:ずんだもん" and "Voiceger:Zundamon". Keep the credits as
long as one recording is in use.
Terms of the voices: https://zunko.jp/con_ongen_kiyaku.html

file             reading                voice
xeraphinite.txt  セラフィナイト         VOICEVOX:ずんだもん
name-ja.txt      チェン コッ ヤオ       VOICEVOX:ずんだもん
name-yue.txt     Zeng⁶ Kok³ Jau⁴        Voiceger:Zundamon
name-zh.txt      Zhèng Kè yōu           Voiceger:Zundamon
name-en.txt      /kəˈjoʊ kiː dʒʌŋ/      Voiceger:Zundamon
eaten-zh.txt     吃了吗？               Voiceger:Zundamon
eaten-yue.txt    食咗饭未呀？           Voiceger:Zundamon
eaten-ja.txt     ご飯食べた？           VOICEVOX:ずんだもん
eaten-ko.txt     밥 먹었어?             Voiceger:Zundamon

VOICEVOX speaks Japanese only. Voiceger is the official model of the same voice
for the other languages. Both ran on the owner's computer, and no name was sent
to a service. The readings were given as phonemes and not as text, and the tones
of the Mandarin and the Cantonese were then set with Praat.

A name alone is too short for Voiceger, and its last syllable breaks up. The
Cantonese one was therefore cut from a whole sentence (鄭恪悠，你好！).

Each file is an MP3 as a data URL, because download managers take over requests
for .mp3. To use another recording:
node -e "console.log('data:audio/mpeg;base64,' + require('fs').readFileSync('new.mp3', 'base64'))" > name-zh.txt

All are equally loud: -31 dB, K-weighted, over the loudest tenth of a second.
