xeraphinite.txt says /sərɑˈfiənət/. It was synthesized with Kokoro-82M
(Apache License 2.0, voice am_michael) from the phonemes "sˌəɹɑfˈiənət".

The file is an MP3 as a data URL, because download managers take over
requests for .mp3. To use another recording:
node -e "console.log('data:audio/mpeg;base64,' + require('fs').readFileSync('new.mp3', 'base64'))" > xeraphinite.txt

It was turned down by 16.5 dB, so that it is not much louder than the cues of
the site. Each step of global_gain in the frames is 1.5 dB, so nothing was
coded again.
