# Jetgo 2.2 speech

The keys in src/voices.json pair a language with a fixed public phrase. Paths in src/neural.json identify generated neural clips. They are synthetic voices. Only finished MP3 files ship with the client.

- Thai clips use [FastThaiG2P v0.3.0](https://github.com/awslabs/FastThaiG2P/releases/tag/v0.3.0) with the Thai Kokoro model and Som voice. The recorded examples use the feminine polite ending when the written guide lists two choices.
- Other neural clips use [Supertone Supertonic 3](https://huggingface.co/Supertone/supertonic-3) with voice F1. Older basic fallback clips use eSpeak NG.
- Saved device voice choices take priority over bundled neural audio. When there is no matching clip, Jetgo ranks available voices by language, locale and quality signals. The browser and operating system control availability. Some browser voices need internet access.
- Gemini voice is optional for eligible accounts. It sends only the selected output and its language after confirmation, shares the existing Gemini usage cap and keeps the generated clip in memory for replay. Never log audio payloads or transcripts. See [Google speech generation](https://ai.google.dev/gemini-api/docs/speech-generation) and [pricing](https://ai.google.dev/gemini-api/docs/pricing).

Run the language and audio checks with `node --test test/v21.test.mjs test/v22.test.mjs`. Listen to new material before publishing. Automated tests cannot certify pronunciation.
