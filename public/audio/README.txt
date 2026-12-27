xeraphinite.txt says /sərɑˈfiənət/. It was synthesized with Kokoro-82M
(Apache License 2.0, voice am_michael) from the phonemes "sˌəɹɑfˈiənət".

The file is an MP3 as a data URL, because download managers take over
requests for .mp3. To use another recording:
node -e "console.log('data:audio/mpeg;base64,' + require('fs').readFileSync('new.mp3', 'base64'))" > xeraphinite.txt
